import { chmodSync, existsSync } from "node:fs";
import { join } from "node:path";
import * as p from "@clack/prompts";
import type { UserConfig } from "../types";
import { resolveBase } from "../utils/paths.ts";
import { safeWrite } from "./fs.ts";
import { render } from "./renderer.ts";
import { resolveTemplates } from "./resolver.ts";

type ConflictStrategy = "overwrite-all" | "one-by-one" | "skip-all";

/**
 * Orchestrates the full install: resolve templates, render, write to disk.
 * Returns the number of files written.
 */
export async function install(config: UserConfig): Promise<number> {
	const entries = resolveTemplates(config.ides, config.features, config.selectedFiles);

	if (entries.length === 0) {
		p.log.warn("No templates matched your selections.");
		return 0;
	}

	if (config.dryRun) {
		const paths = entries.map((e) => e.dest);
		p.log.info(`[dry-run] Would write:\n${buildTree(paths)}`);
		return entries.length;
	}

	const vars: Record<string, string> = {
		projectName: config.projectName ?? guessProjectName(),
		language: config.lang,
	};

	// Check for conflicts upfront and ask once
	let strategy: ConflictStrategy = "overwrite-all";
	if (!config.force) {
		const ide = config.ides[0];
		if (ide) {
			const idePrefix = `.${ide}/`;
			const resolveDest = (d: string) => {
				if (config.scope === "global" && d.startsWith(idePrefix)) {
					return join(resolveBase(ide, "global"), d.slice(idePrefix.length));
				}
				return join(process.cwd(), d);
			};
			const conflicts = entries.map((e) => e.dest).filter((d) => existsSync(resolveDest(d)));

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
	}

	let written = 0;
	const writtenPaths: string[] = [];

	for (const entry of entries) {
		const raw = await Bun.file(entry.srcPath).text();
		const content = render(raw, vars);

		const ide = config.ides[0];
		if (!ide) continue;

		// For global scope, IDE-config files (dest starts with .<ide>/) go to
		// ~/.<ide>/ with the prefix stripped. Project-level files (CLAUDE.md, etc.)
		// always go to cwd.
		const idePrefix = `.${ide}/`;
		let dest: string;
		if (config.scope === "global" && entry.dest.startsWith(idePrefix)) {
			const base = resolveBase(ide, "global");
			dest = join(base, entry.dest.slice(idePrefix.length));
		} else {
			dest = join(process.cwd(), entry.dest);
		}

		const force = config.force || strategy === "overwrite-all";
		const skip = strategy === "skip-all" && existsSync(dest);

		if (skip) continue;

		const ok = await safeWrite(dest, content, {
			force,
			// Only prompt per-file in one-by-one mode
			promptOverwrite: strategy === "one-by-one",
		});

		if (ok) {
			if (entry.dest.endsWith(".sh")) {
				chmodSync(dest, 0o755);
			}
			writtenPaths.push(entry.dest);
			written++;
		}
	}

	if (writtenPaths.length > 0) {
		p.log.success(buildTree(writtenPaths));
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
