#!/usr/bin/env node
// Board checks for one direction: screenshots, console errors, overflow, font loading.
// Usage (from the project root): node <this file> <feature_name> <direction letter, e.g. b>
// Writes specs/<feature>/prototype-eval/direction-<x>/board-overview.png and board-<n>-<label>.png,
// prints a small JSON-like report. Exit code 1 when a hard check fails.
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [feature, letterArg] = process.argv.slice(2);
if (!feature || !letterArg) {
  console.error("usage: shoot-board.mjs <feature_name> <direction letter>");
  process.exit(2);
}
const dir = `direction-${letterArg.replace(/^direction-/, "").toLowerCase()}`;
const file = join(process.cwd(), "prototype", feature, dir, "board.html");
const outDir = join(process.cwd(), "specs", feature, "prototype-eval", dir);
if (!existsSync(file)) {
  console.log(JSON.stringify({ direction: dir, error: "board.html missing" }));
  process.exit(1);
}

async function loadPlaywright() {
  const bases = [process.cwd()];
  try {
    const g = execSync("npm root -g", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    bases.push(join(g, "@playwright", "cli"), g);
  } catch {}
  try {
    const bin = execSync("command -v playwright-cli", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    if (bin)
      bases.push(
        dirname(execSync(`readlink -f "${bin}"`, { encoding: "utf8" }).trim()),
      );
  } catch {}
  for (const base of bases)
    for (const name of ["playwright-core", "playwright"]) {
      try {
        const req = createRequire(join(base, "noop.js"));
        return await import(pathToFileURL(req.resolve(name)).href).then(
          (m) => m.default ?? m,
        );
      } catch {}
    }
  throw new Error(
    "playwright not found (install: npm install -g @playwright/cli@latest)",
  );
}

const pw = await loadPlaywright();
let browser;
for (const opts of [{}, { channel: "chrome" }, { channel: "msedge" }]) {
  try {
    browser = await pw.chromium.launch(opts);
    break;
  } catch {}
}
if (!browser) {
  console.log(
    JSON.stringify({
      direction: dir,
      error: "no browser could be launched (playwright-cli install-browser)",
    }),
  );
  process.exit(1);
}

const html = readFileSync(file, "utf8");
const declared = [...html.matchAll(/data-width\s*=\s*["'](\d+)/g)].map(
  (m) => +m[1],
);
const vw = declared.some((w) => w >= 1024) || !declared.length ? 1440 : 1800;
mkdirSync(outDir, { recursive: true });
const page = await browser.newPage({ viewport: { width: vw, height: 900 } });
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(pathToFileURL(resolve(file)).href, { waitUntil: "load" });
await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
await page.evaluate(() => document.fonts.ready).catch(() => {});

const info = await page.evaluate(() => {
  const root = getComputedStyle(document.documentElement);
  const families = new Set();
  for (const v of ["--font-display", "--font-body"]) {
    const raw = root.getPropertyValue(v);
    const first = raw
      .split(",")[0]
      ?.trim()
      .replace(/^["']|["']$/g, "");
    if (first) families.add(first);
  }
  const fontMissing = [...families].filter(
    (f) =>
      !/^(serif|sans-serif|monospace|system-ui)$/i.test(f) &&
      !document.fonts.check(`16px "${f}"`),
  );
  const frames = [...document.querySelectorAll("[data-frame]")].map((f, i) => {
    const fr = f.getBoundingClientRect();
    let over = 0;
    for (const c of f.querySelectorAll("*")) {
      const r = c.getBoundingClientRect();
      if (r.width && r.right > fr.right + 1) over++;
    }
    return {
      i: i + 1,
      label: f.getAttribute("data-frame"),
      width: Math.round(fr.width),
      over,
    };
  });
  return {
    families: [...families],
    fontMissing,
    frames,
    overflow:
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  };
});

await page.screenshot({
  path: join(outDir, "board-overview.png"),
  fullPage: true,
});
const handles = await page.$$("[data-frame]");
const shots = ["board-overview.png"];
for (let i = 0; i < handles.length; i++) {
  const label = String(info.frames[i].label || `frame-${i + 1}`)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const name = `board-${i + 1}-${label}.png`;
  await handles[i].screenshot({ path: join(outDir, name) });
  shots.push(name);
}
await browser.close();

const frameProblems = info.frames
  .filter((f) => f.over > 0)
  .map((f) => `frame ${f.i} "${f.label}": ${f.over} elements overflow`);
const hardFail =
  errors.length > 0 || info.overflow > 0 || frameProblems.length > 0;
console.log(
  JSON.stringify(
    {
      direction: dir,
      sizeKB: +(statSync(file).size / 1024).toFixed(1),
      viewport: vw,
      consoleErrors: errors.slice(0, 3),
      pageOverflowPx: info.overflow,
      frames: info.frames.length,
      frameProblems,
      fonts: info.families,
      fontsNotLoaded: info.fontMissing,
      screenshots: shots,
      result: hardFail ? "FAIL" : "PASS",
    },
    null,
    1,
  ),
);
process.exit(hardFail ? 1 : 0);
