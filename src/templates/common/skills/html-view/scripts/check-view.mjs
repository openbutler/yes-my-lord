#!/usr/bin/env node
// Hard checks for one view: catches the "markdown dumped into a <pre>" page and the constraints the web iframe needs.
// Usage: node <this file> specs/<feature>/views/<name>.html
// Prints one line per failed check, then PASS or FAIL. Exit code 1 on FAIL.
import { readFileSync } from "node:fs";

const file = process.argv[2];
if (!file) {
  console.error("usage: check-view.mjs <view.html>");
  process.exit(2);
}
const html = readFileSync(file, "utf8");
const css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join("\n");
const withoutBlocks = html.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, "");
const pres = [...html.matchAll(/<pre[^>]*>([\s\S]*?)<\/pre>/gi)].map((m) => m[1]);
const textareas = [...html.matchAll(/<textarea[^>]*>([\s\S]*?)<\/textarea>/gi)];
const kb = Buffer.byteLength(html) / 1024;

const failures = [];
const check = (ok, message) => {
  if (!ok) failures.push(message);
};

// 1. Markdown source shown as page content.
const markdownLike = pres.filter((p) => /^\s*#{1,4} \S/m.test(p) || /^\s*\|?\s*-{3,}\s*\|/m.test(p));
check(markdownLike.length === 0, `${markdownLike.length} <pre> block(s) contain markdown (headings or table rules). Render them as headings, tables and lists.`);

// 2. A real stylesheet, real structure.
check(css.length >= 2500, `stylesheet is only ${css.length} bytes; imitate an example in examples/ (palette, spacing, cards).`);
const headings = (withoutBlocks.match(/<h[1-4][\s>]/gi) || []).length;
check(headings >= 3, `only ${headings} heading(s); structure the page into sections.`);
const structured = (withoutBlocks.match(/<(table|details|svg|section|article|figure)[\s>]/gi) || []).length;
check(structured >= 3, "no tables, sections, collapsibles or diagrams; the page reads as plain text.");

// 3. Self-contained.
check(!/<link\b[^>]*rel=["']?stylesheet/i.test(html), "external stylesheet <link>.");
check(!/<script\b[^>]*\bsrc=/i.test(html), "external <script src>.");
check(!/<(img|iframe|source|video|audio)\b[^>]*\bsrc=["'](?!data:)[^"']+/i.test(html.replace(/srcdoc=("[^"]*"|'[^']*')/gi, "")), "an <img>/<iframe> loads a file or URL; inline it or use a data URI.");
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join("\n");
check(!/\b(localStorage|sessionStorage|document\.cookie)\b/.test(scripts), "uses persistent storage, which the web iframe blocks.");
check(!/\b(fetch|XMLHttpRequest)\s*\(/.test(scripts), "makes a network request.");

// 4. Export.
check(/<!--\s*→/.test(html), "no export marker line (<!-- → specs/.../file.md -->).");
check(/<button\b/i.test(html), "no button; the view needs an export button.");
check(textareas.length >= 1, "no visible <textarea> for the clipboard fallback.");

// 5. Proportion.
check(kb <= 150, `${kb.toFixed(0)} KB is too big; show changed hunks only, collapse generated files, link long documents.`);

console.log(`${file}: ${kb.toFixed(0)} KB, ${headings} headings, ${css.length} B css, ${pres.length} <pre>`);
for (const message of failures) console.log(`FAIL  ${message}`);
console.log(failures.length === 0 ? "PASS" : "FAIL");
process.exit(failures.length === 0 ? 0 : 1);
