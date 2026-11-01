import { describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { discoverAllFeatures, TEMPLATES_DIR } from "../utils/discover.ts";
import { resolveTemplates } from "./resolver";

const IDES = ["opencode", "claude", "vscode"];
const FEATURES = discoverAllFeatures(IDES);

describe("resolveTemplates instructions file", () => {
	test("no entry dest ends in AGENTS.md for any IDE/feature combo", () => {
		for (const ide of IDES) {
			for (const features of [[], FEATURES]) {
				for (const e of resolveTemplates([ide], features)) {
					expect(e.dest.endsWith("AGENTS.md")).toBe(false);
				}
			}
		}
		for (const e of resolveTemplates(IDES, FEATURES)) {
			expect(e.dest.endsWith("AGENTS.md")).toBe(false);
		}
	});

	test.each([
		["opencode", ".opencode/yes-my-lord.md"],
		["claude", ".claude/yes-my-lord.md"],
		["vscode", ".github/instructions/yes-my-lord.instructions.md"],
	])("%s dest", (ide, dest) => {
		const e = resolveTemplates([ide], []).find((x) => x.key === `${ide}/yes-my-lord.md`);
		expect(e?.dest).toBe(dest);
		expect(e?.srcPath).toBe(join(TEMPLATES_DIR, "common", "yes-my-lord.md"));
	});

	test("vscode header has applyTo frontmatter; claude/opencode have none", () => {
		const entries = resolveTemplates(IDES, []);
		const vs = entries.find((x) => x.key === "vscode/yes-my-lord.md");
		expect(vs?.headerPath?.endsWith("vscode/yes-my-lord.header.md")).toBe(true);
		expect(readFileSync(vs?.headerPath ?? "", "utf8").startsWith('---\napplyTo: "**"\n---')).toBe(
			true,
		);
		expect(entries.find((x) => x.key === "claude/yes-my-lord.md")?.headerPath).toBeUndefined();
		expect(entries.find((x) => x.key === "opencode/yes-my-lord.md")?.headerPath).toBeUndefined();
	});

	test("header file never emitted as entry", () => {
		const entries = resolveTemplates(IDES, FEATURES);
		expect(entries.some((e) => e.dest.endsWith(".header.md"))).toBe(false);
		expect(entries.some((e) => e.dest === ".vscode/yes-my-lord.md")).toBe(false);
	});

	test("one yes-my-lord entry per IDE", () => {
		const entries = resolveTemplates(IDES, FEATURES).filter((e) =>
			e.key.endsWith("/yes-my-lord.md"),
		);
		expect(entries.map((e) => e.key).sort()).toEqual([
			"claude/yes-my-lord.md",
			"opencode/yes-my-lord.md",
			"vscode/yes-my-lord.md",
		]);
	});

	test("common/AGENTS.md is gone", () => {
		expect(existsSync(join(TEMPLATES_DIR, "common", "AGENTS.md"))).toBe(false);
	});
});

describe("resolveTemplates header exclusion (fixture)", () => {
	test("*.header.md skipped in plugin and ordinary feature scans", () => {
		const dir = mkdtempSync(join(tmpdir(), "yml-resolver-"));
		try {
			const put = (rel: string) => {
				const f = join(dir, rel);
				mkdirSync(join(f, ".."), { recursive: true });
				writeFileSync(f, "x");
			};
			put("opencode/plugin/demo/index.ts");
			put("opencode/plugin/demo/example.header.md");
			put("opencode/hooks/a.md");
			put("opencode/hooks/a.header.md");
			const entries = resolveTemplates(["opencode"], ["plugin", "hooks"], undefined, dir);
			const dests = entries.map((e) => e.dest);
			expect(dests).toContain(".opencode/plugin/demo/index.ts");
			expect(dests).toContain(".opencode/hooks/a.md");
			expect(dests.some((d) => d.endsWith(".header.md"))).toBe(false);
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	});
});
