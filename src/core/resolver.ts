import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { Glob } from "bun";
import type { TemplateEntry } from "../types";
import { TEMPLATES_DIR } from "../utils/discover.ts";

/**
 * Explicit dest overrides for files that don't follow the default convention.
 * Key: template path relative to templates dir (e.g. "cursor/rules/cursorrules.md")
 * Value: destination path relative to project root
 *
 * Default convention: .<ide>/<feature>/<file>
 * Add an entry here for anything that deviates (root-level files, renamed files, etc.)
 */
const DEST_OVERRIDES: Record<string, string> = {
	// Claude — root-level files
	"claude/CLAUDE.md": "CLAUDE.md",
	"claude/AGENTS.md": "AGENTS.md",
	"claude/.mcp.json": ".mcp.json",
	"claude/settings.json": "settings.json",
	// Cursor — .cursorrules is a dotfile at root
	"cursor/rules/cursorrules.md": ".cursorrules",
	// VS Code — copilot instructions go under .github/
	"vscode/rules/copilot-instructions.md": ".github/copilot-instructions.md",
	// OpenCode — root-level files
	"opencode/rules/AGENTS.md": "AGENTS.md",
	"opencode/rules/opencode.json": "opencode.json",
	"opencode/mcp/mcp.json": "mcp.json",
};

/**
 * Derive the destination path from a template's relative path.
 *
 * Default: .<ide>/<feature>/<file>  (e.g. .claude/skills/commit.md)
 * Exceptions live in DEST_OVERRIDES above.
 */
function deriveDest(templateRelPath: string): string {
	const override = DEST_OVERRIDES[templateRelPath];
	if (override) return override;

	// Default: .<ide>/<feature>/<file>
	const parts = templateRelPath.split("/");
	const ide = parts[0] ?? "";
	const rest = parts.slice(1).join("/");
	return `.${ide}/${rest}`;
}

/**
 * Scan the templates directory and resolve which templates to install
 * based on user's IDE + feature selections.
 *
 * Folder structure: templates/<ide>/<feature>/<file>
 * Just drop a file in the right folder — no registry or matrix needed.
 *
 * @param selectedFiles - Optional map of feature → allowed file names.
 *   If a feature has an entry, only those files are included.
 *   If a feature has no entry, all files in that feature are included.
 */
export function resolveTemplates(
	ides: string[],
	features: string[],
	selectedFiles?: Record<string, string[]>,
): TemplateEntry[] {
	const entries: TemplateEntry[] = [];
	const seen = new Set<string>();

	for (const ide of ides) {
		const ideDir = join(TEMPLATES_DIR, ide);
		if (!existsSync(ideDir)) continue;

		// 1. Always include root-level files (e.g. CLAUDE.md, AGENTS.md, .mcp.json)
		const rootFiles = readdirSync(ideDir).filter((f) => statSync(join(ideDir, f)).isFile());
		for (const match of rootFiles) {
			const key = `${ide}/${match}`;
			const dest = deriveDest(key);

			if (!seen.has(dest)) {
				seen.add(dest);
				entries.push({
					key,
					dest,
					srcPath: join(ideDir, match),
				});
			}
		}

		// 2. Include files from selected features (IDE-specific + common)
		for (const feature of features) {
			const allowed = selectedFiles?.[feature];

			// Scan both common and IDE-specific feature dirs
			const featureDirs = [
				join(TEMPLATES_DIR, "common", feature),
				join(TEMPLATES_DIR, ide, feature),
			];

			for (const featureDir of featureDirs) {
				if (!existsSync(featureDir)) continue;
				const glob = new Glob("**/*");

				for (const match of glob.scanSync({ cwd: featureDir, onlyFiles: true })) {
					// If specific files were selected for this feature, filter
					if (allowed && !allowed.includes(match)) continue;

					// Use IDE prefix for dest so common files land under .<ide>/
					const key = `${ide}/${feature}/${match}`;
					const dest = deriveDest(key);

					// Deduplicate by dest path — IDE-specific overrides common
					if (!seen.has(dest)) {
						seen.add(dest);
						entries.push({
							key,
							dest,
							srcPath: join(featureDir, match),
						});
					}
				}
			}
		}
	}

	return entries;
}
