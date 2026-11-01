import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { UserConfig } from "../types";

const logs: { level: string; msg: string }[] = [];
let selectChoice: string = "skip-all";
let confirmAnswer = false;
let selectCalls: { message: string }[] = [];

const log = (level: string) => (msg: string) => {
	logs.push({ level, msg });
};
mock.module("@clack/prompts", () => ({
	log: {
		info: log("info"),
		warn: log("warn"),
		success: log("success"),
		error: log("error"),
		message: log("message"),
	},
	select: async (o: { message: string }) => {
		selectCalls.push(o);
		return selectChoice;
	},
	confirm: async () => confirmAnswer,
	isCancel: () => false,
	cancel: () => {},
}));

// Bun's homedir() ignores $HOME, so redirect the global base dirs explicitly (never touch real home).
const GLOBAL_BASES: Record<string, string> = {
	claude: ".claude",
	opencode: ".config/opencode",
	vscode: ".vscode",
};
let home = "";
mock.module("../utils/paths.ts", () => ({
	resolveBase: (ide: string, scope: string) => {
		if (scope !== "global") return process.cwd();
		if (!home.startsWith(tmpdir())) throw new Error("home not a temp dir");
		return join(home, GLOBAL_BASES[ide] ?? `.${ide}`);
	},
}));

const { install, processOpencodeConfig } = await import("./installer");

let root: string;
let cwd: string;
let cwdSpy: ReturnType<typeof spyOn>;

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), "yml-installer-"));
	cwd = join(root, "proj");
	home = join(root, "home");
	mkdirSync(cwd, { recursive: true });
	mkdirSync(home, { recursive: true });
	cwdSpy = spyOn(process, "cwd").mockReturnValue(cwd);
	logs.length = 0;
	selectChoice = "skip-all";
	confirmAnswer = false;
	selectCalls = [];
});

afterEach(() => {
	cwdSpy.mockRestore();
	home = "";
	rmSync(root, { recursive: true, force: true });
});

const cfg = (over: Partial<UserConfig>): UserConfig => ({
	langs: ["typescript"],
	ides: ["claude"],
	features: [],
	scope: "local",
	prune: false,
	projectName: "demo",
	...over,
});

const read = (p: string) => readFileSync(p, "utf8");
const parseJsonc = (s: string) => JSON.parse(s) as { instructions?: string[] };

describe("opencode instructions", () => {
	test("local writes relative instructions entry", async () => {
		await install(cfg({ ides: ["opencode"] }));
		expect(parseJsonc(read(join(cwd, "opencode.jsonc"))).instructions).toEqual([
			".opencode/yes-my-lord.md",
		]);
	});

	test("global uses absolute path under home", async () => {
		await install(cfg({ ides: ["opencode"], scope: "global" }));
		const f = join(home, ".config/opencode/opencode.jsonc");
		expect(parseJsonc(read(f)).instructions).toEqual([
			join(home, ".config/opencode/yes-my-lord.md"),
		]);
		expect(existsSync(join(home, ".config/opencode/yes-my-lord.md"))).toBe(true);
	});

	test("template has instructions placeholder", () => {
		const tpl = readFileSync(join(import.meta.dir, "../templates/opencode/opencode.jsonc"), "utf8");
		expect(tpl).toContain('"instructions": ["{{opencodeInstructionsPath}}"]');
	});

	test("local render has exactly one instructions entry", async () => {
		await install(cfg({ ides: ["opencode"] }));
		expect(parseJsonc(read(join(cwd, "opencode.jsonc"))).instructions).toEqual([
			".opencode/yes-my-lord.md",
		]);
	});

	test("invalid JSON still contains rendered instructions path", () => {
		const out = processOpencodeConfig(
			'{ "instructions": ["{{opencodeInstructionsPath}}"], oops',
			[],
			{ opencodeInstructionsPath: ".opencode/yes-my-lord.md" },
			".opencode/yes-my-lord.md",
		);
		expect(out).toContain('"instructions": [".opencode/yes-my-lord.md"]');
	});

	test("no duplicates and existing entries preserved", () => {
		const tpl = '{ "instructions": ["a.md", ".opencode/yes-my-lord.md"] }';
		const out = parseJsonc(processOpencodeConfig(tpl, [], {}, ".opencode/yes-my-lord.md"));
		expect(out.instructions).toEqual(["a.md", ".opencode/yes-my-lord.md"]);
		const out2 = parseJsonc(processOpencodeConfig('{ "instructions": ["a.md"] }', [], {}, "x.md"));
		expect(out2.instructions).toEqual(["a.md", "x.md"]);
	});

	test("kept existing opencode.jsonc logs exact line to add", async () => {
		writeFileSync(join(cwd, "opencode.jsonc"), "{}");
		await install(cfg({ ides: ["opencode"] }));
		expect(read(join(cwd, "opencode.jsonc"))).toBe("{}");
		const warn = logs.find((l) => l.level === "warn" && l.msg.startsWith("Kept existing"));
		expect(warn?.msg).toBe(
			`Kept existing ${join(cwd, "opencode.jsonc")}. Add this line to it: "instructions": [".opencode/yes-my-lord.md"]`,
		);
	});
});

describe("CLAUDE.md import", () => {
	const line = "@.claude/yes-my-lord.md";

	test("missing CLAUDE.md -> template written with import", async () => {
		await install(cfg({}));
		expect(read(join(cwd, "CLAUDE.md"))).toContain(line);
	});

	for (const mode of ["skip-all", "one-by-one", "overwrite-all", "force"]) {
		test(`existing content preserved, import appended once (${mode})`, async () => {
			writeFileSync(join(cwd, "CLAUDE.md"), "# Mine\nhello");
			// a conflicting file so the prompt happens for non-force modes
			mkdirSync(join(cwd, ".claude"), { recursive: true });
			writeFileSync(join(cwd, ".claude/yes-my-lord.md"), "old");
			selectChoice = mode;
			const c = cfg({ force: mode === "force" });
			await install(c);
			const once = read(join(cwd, "CLAUDE.md"));
			expect(once).toBe(`# Mine\nhello\n\n${line}\n`);
			await install(c);
			expect(read(join(cwd, "CLAUDE.md"))).toBe(once);
		});
	}

	test("failed CLAUDE.md write rejects install and is not logged as appended", async () => {
		writeFileSync(join(cwd, "CLAUDE.md"), "# Mine\n");
		const realWrite = Bun.write;
		const spy = spyOn(Bun, "write").mockImplementation(((dest: unknown, ...rest: unknown[]) =>
			String(dest).endsWith("CLAUDE.md")
				? Promise.reject(new Error("disk full"))
				: (realWrite as (...a: unknown[]) => Promise<number>)(dest, ...rest)) as typeof Bun.write);
		try {
			await expect(install(cfg({}))).rejects.toThrow("disk full");
		} finally {
			spy.mockRestore();
		}
		expect(logs.some((l) => l.msg.startsWith("Appended"))).toBe(false);
	});

	test("CLAUDE.md not in conflicts prompt", async () => {
		writeFileSync(join(cwd, "CLAUDE.md"), "x\n");
		await install(cfg({}));
		expect(selectCalls.length).toBe(0);
		expect(logs.some((l) => l.msg.includes("already exist"))).toBe(false);
	});

	test("project AGENTS.md untouched", async () => {
		writeFileSync(join(cwd, "AGENTS.md"), "my agents\r\n");
		await install(cfg({ ides: ["claude", "opencode", "vscode"] }));
		expect(read(join(cwd, "AGENTS.md"))).toBe("my agents\r\n");
	});

	test("global template uses ~ import and appends into ~/.claude/CLAUDE.md", async () => {
		await install(cfg({ scope: "global" }));
		const f = join(home, ".claude/CLAUDE.md");
		expect(read(f)).toContain("@~/.claude/yes-my-lord.md");
		writeFileSync(f, "mine");
		await install(cfg({ scope: "global" }));
		expect(read(f)).toBe("mine\n\n@~/.claude/yes-my-lord.md\n");
	});
});

describe("vscode instructions", () => {
	test("local writes frontmatter + body", async () => {
		await install(cfg({ ides: ["vscode"] }));
		const t = read(join(cwd, ".github/instructions/yes-my-lord.instructions.md"));
		expect(t.startsWith('---\napplyTo: "**"\n---')).toBe(true);
		expect(t.length).toBeGreaterThan(40);
	});

	test("global skips .github and logs note", async () => {
		await install(cfg({ ides: ["vscode"], scope: "global" }));
		expect(existsSync(join(home, ".github"))).toBe(false);
		expect(existsSync(join(cwd, ".github"))).toBe(false);
		expect(logs.some((l) => l.msg.startsWith("Skipped VS Code instructions"))).toBe(true);
	});

	test("global dry-run omits file and prints skip note", async () => {
		const n = await install(cfg({ ides: ["vscode"], scope: "global", dryRun: true }));
		expect(logs.some((l) => l.msg.includes("yes-my-lord.instructions.md"))).toBe(false);
		expect(logs.some((l) => l.msg.startsWith("Skipped VS Code instructions"))).toBe(true);
		expect(n).toBe(0);
		expect(existsSync(join(home, ".github"))).toBe(false);
	});
});
