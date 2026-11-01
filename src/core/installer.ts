import { chmodSync, existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import * as p from "@clack/prompts";
import type { Language, TemplateEntry, UserConfig } from "../types";
import { discoverAllFeatures } from "../utils/discover.ts";
import { resolveBase } from "../utils/paths.ts";
import { safeWrite } from "./fs.ts";
import { stripJsonComments, stripTrailingCommas } from "./jsonc.ts";
import { render } from "./renderer.ts";
import { resolveTemplates } from "./resolver.ts";

type ConflictStrategy = "overwrite-all" | "one-by-one" | "skip-all";

/**
 * Formatter configuration mapping for OpenCode based on selected languages.
 */
const FORMATTER_MAP: Record<Language, string | null> = {
	typescript: "biome",
	python: "ruff",
	rust: "rustfmt",
	go: "gofmt",
	generic: null,
};

/**
 * Generate formatter configuration for opencode.jsonc based on selected languages.
 */
function generateFormatterConfig(langs: Language[]): Record<string, unknown> {
	const formatters: Record<string, unknown> = {};
	for (const lang of langs) {
		const formatter = FORMATTER_MAP[lang];
		if (formatter) {
			formatters[formatter] = { disabled: false };
		}
	}
	return formatters;
}

/**
 * Process opencode.jsonc template to inject formatter configuration.
 */
export function processOpencodeConfig(
	templateContent: string,
	langs: Language[],
	vars: Record<string, string>,
	instructionsPath?: string,
): string {
	// First apply template variables
	let content = render(templateContent, vars);

	// Parse as JSON to inject formatters (strip comments first since it's JSONC)
	try {
		const jsonContent = stripTrailingCommas(stripJsonComments(content));
		const config = JSON.parse(jsonContent) as Record<string, unknown>;

		// Inject formatter configuration
		config.formatter = generateFormatterConfig(langs);

		// Register the shared instructions file (no duplicates, keep existing entries)
		if (instructionsPath) {
			const existing = Array.isArray(config.instructions) ? (config.instructions as unknown[]) : [];
			if (!existing.includes(instructionsPath)) existing.push(instructionsPath);
			config.instructions = existing;
		}

		// Re-serialize with proper formatting
		content = JSON.stringify(config, null, "\t");
	} catch {
		// If parsing fails, just return the rendered content
		p.log.warn(
			"Could not inject formatter config into opencode.jsonc — file may contain invalid JSON.",
		);
	}

	return content;
}

const CLAUDE_MD_KEY = "claude/CLAUDE.md";

/** Append the import line to an existing CLAUDE.md. Returns true if the file changed. */
async function appendClaudeImport(dest: string, importLine: string): Promise<boolean> {
	const text = readFileSync(dest, "utf8");
	if (text.split("\n").some((l) => l.trim() === importLine)) return false;
	let base = text.endsWith("\n") || text === "" ? text : `${text}\n`;
	if (base !== "" && !base.endsWith("\n\n")) base += "\n";
	await Bun.write(dest, `${base}${importLine}\n`);
	return true;
}

/**
 * Orchestrates the full install: resolve templates, render, write to disk.
 * Returns the number of files written.
 */
export async function install(config: UserConfig): Promise<number> {
	const entries = resolveTemplates(config.ides, config.features, config.selectedFiles);
	const prunedDirs = getFeatureDirsToPrune(config);

	if (entries.length === 0 && prunedDirs.length === 0) {
		p.log.warn("No templates matched your selections.");
		return 0;
	}

	// VS Code instructions (.github/) have no global location: skip and tell the user once
	const skippedGlobal =
		config.scope === "global" && entries.some((entry) => isVscodeInstructions(entry));
	if (skippedGlobal) {
		p.log.info(
			"Skipped VS Code instructions: .github/instructions has no global location (use local scope).",
		);
	}

	if (config.dryRun) {
		const paths = entries.flatMap((entry) => resolveDestinations(entry, config));
		if (paths.length > 0) {
			p.log.info(`[dry-run] Would write:\n${buildTree(paths)}`);
		}
		if (prunedDirs.length > 0) {
			p.log.info(`[dry-run] Would prune:\n${buildTree(prunedDirs)}`);
		}
		return entries.filter((entry) => resolveDestinations(entry, config).length > 0).length;
	}

	const isGlobal = config.scope === "global";
	const opencodeInstructions = isGlobal
		? join(resolveBase("opencode", "global"), "yes-my-lord.md")
		: ".opencode/yes-my-lord.md";
	const vars: Record<string, string> = {
		projectName: config.projectName ?? guessProjectName(),
		instructionsImport: isGlobal ? "~/.claude/yes-my-lord.md" : ".claude/yes-my-lord.md",
		opencodeInstructionsPath: opencodeInstructions,
	};

	// Check for conflicts upfront and ask once
	let strategy: ConflictStrategy = "overwrite-all";
	if (!config.force) {
		const conflicts = entries
			.filter((entry) => entry.key !== CLAUDE_MD_KEY)
			.flatMap((entry) => resolveDestinations(entry, config))
			.filter((dest) => existsSync(dest));

		if (conflicts.length > 0) {
			p.log.warn(
				`${conflicts.length} file${conflicts.length === 1 ? "" : "s"} already exist:\n${buildTree(conflicts)}`,
			);
			const choice = await p.select({
				message: "How to handle existing files?",
				options: [
					{ value: "overwrite-all" as const, label: "Overwrite all" },
					{ value: "one-by-one" as const, label: "Review one by one" },
					{ value: "skip-all" as const, label: "Skip all existing" },
				],
			});
			if (p.isCancel(choice)) {
				p.cancel("Cancelled.");
				process.exit(0);
			}
			strategy = choice;
		}
	}

	let written = 0;
	const writtenPaths: string[] = [];
	const removedPaths: string[] = [];

	for (const dir of prunedDirs) {
		if (!existsSync(dir)) continue;
		rmSync(dir, { recursive: true, force: true });
		removedPaths.push(dir);
	}

	for (const entry of entries) {
		let raw = await Bun.file(entry.srcPath).text();

		// If this is an agent with an IDE-specific header, combine them
		if (entry.headerPath) {
			const header = await Bun.file(entry.headerPath).text();
			raw = `${header}\n\n${raw}`;
		}

		let content: string;
		// Special handling for opencode.jsonc to inject formatter config
		if (entry.dest === "opencode.jsonc") {
			content = processOpencodeConfig(raw, config.langs, vars, opencodeInstructions);
		} else {
			content = render(raw, vars);
		}

		for (const dest of resolveDestinations(entry, config)) {
			// CLAUDE.md is never overwritten: append the import line instead
			if (entry.key === CLAUDE_MD_KEY && existsSync(dest)) {
				const importLine = `@${vars.instructionsImport}`;
				if (await appendClaudeImport(dest, importLine)) {
					p.log.info(`Appended ${importLine} to ${dest}`);
					writtenPaths.push(dest);
					written++;
				} else {
					p.log.info(`${dest} already imports ${importLine}`);
				}
				continue;
			}

			const force = config.force || strategy === "overwrite-all";
			const skip = strategy === "skip-all" && existsSync(dest);

			const warnKept = () => {
				if (entry.dest === "opencode.jsonc") {
					p.log.warn(
						`Kept existing ${dest}. Add this line to it: "instructions": ["${opencodeInstructions}"]`,
					);
				}
			};

			if (skip) {
				warnKept();
				continue;
			}

			const ok = await safeWrite(dest, content, {
				force,
				promptOverwrite: strategy === "one-by-one",
			});

			if (!ok) warnKept();

			if (ok) {
				if (entry.dest.endsWith(".sh")) {
					chmodSync(dest, 0o755);
				}
				writtenPaths.push(dest);
				written++;
			}
		}
	}

	if (writtenPaths.length > 0) {
		p.log.success(buildTree(writtenPaths));
	}

	if (removedPaths.length > 0) {
		p.log.warn(`Pruned deselected feature directories:\n${buildTree(removedPaths)}`);
	}

	return written;
}

/**
 * Build an ASCII tree from a list of file paths.
 */
function buildTree(paths: string[]): string {
	interface TreeNode {
		children: Map<string, TreeNode>;
	}

	const root: TreeNode = { children: new Map() };

	// Build tree structure
	for (const p of paths) {
		const parts = p.split("/");
		let node = root;
		for (const part of parts) {
			if (!node.children.has(part)) {
				node.children.set(part, { children: new Map() });
			}
			node = node.children.get(part) ?? node;
		}
	}

	// Render tree
	const lines: string[] = [];

	function render(node: TreeNode, prefix: string): void {
		const entries = [...node.children.entries()];
		for (let i = 0; i < entries.length; i++) {
			const entry = entries[i];
			if (!entry) continue;
			const [name, child] = entry;
			const isLast = i === entries.length - 1;
			const connector = isLast ? "└── " : "├── ";
			const isDir = child.children.size > 0;
			lines.push(`${prefix}${connector}${name}${isDir ? "/" : ""}`);
			if (isDir) {
				render(child, prefix + (isLast ? "    " : "│   "));
			}
		}
	}

	render(root, "");
	return lines.join("\n");
}

function guessProjectName(): string {
	const cwd = process.cwd();
	return cwd.split("/").pop() ?? "my-project";
}

function resolveDestinations(entry: TemplateEntry, config: UserConfig): string[] {
	const { dest, key } = entry;
	const sourceScope = key.split("/")[0] ?? "";

	if (config.scope === "global" && isVscodeInstructions(entry)) return [];

	if (config.scope === "local") {
		return [join(process.cwd(), dest)];
	}

	if (dest.startsWith(".")) {
		const ide = dest.slice(1).split("/")[0] ?? "";
		const prefix = `.${ide}/`;
		return [join(resolveBase(ide, "global"), dest.slice(prefix.length))];
	}

	return [join(resolveBase(sourceScope, "global"), dest)];
}

function isVscodeInstructions(entry: TemplateEntry): boolean {
	return entry.dest.startsWith(".github/");
}

function getFeatureDirsToPrune(config: UserConfig): string[] {
	if (config.prune === false) {
		return [];
	}

	const selected = new Set(config.features);
	const featuresToPrune = discoverAllFeatures(config.ides).filter(
		(feature) => !selected.has(feature),
	);

	if (featuresToPrune.length === 0) {
		return [];
	}

	const dirs: string[] = [];
	for (const ide of config.ides) {
		const base =
			config.scope === "global" ? resolveBase(ide, "global") : join(process.cwd(), `.${ide}`);
		for (const feature of featuresToPrune) {
			dirs.push(join(base, feature));
		}
	}

	return dirs;
}
