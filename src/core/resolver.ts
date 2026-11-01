import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { Glob } from "bun";
import type { TemplateEntry } from "../types";
import { TEMPLATES_DIR } from "../utils/discover.ts";

/**
 * Explicit dest overrides for files that don't follow the default convention.
 * Key: template path relative to templates dir.
 * Value: destination path relative to project root.
 *
 * Root-level files in templates/common and templates/<ide> automatically map
 * to the project root. Add an entry here only for true exceptions.
 */
const DEST_OVERRIDES: Record<string, string> = {
	"opencode/yes-my-lord.md": ".opencode/yes-my-lord.md",
	"claude/yes-my-lord.md": ".claude/yes-my-lord.md",
	"vscode/yes-my-lord.md": ".github/instructions/yes-my-lord.instructions.md",
};

/** Shared instructions body (installed once per selected IDE). */
const INSTRUCTIONS_FILE = "yes-my-lord.md";
const INSTRUCTIONS_HEADER = "yes-my-lord.header.md";

/**
 * Derive the destination path from a template's relative path.
 *
 * Default:
 * - <ide>/<file> or common/<file> => <file> at project root
 * - <ide>/<feature>/<file> => .<ide>/<feature>/<file>
 * Exceptions live in DEST_OVERRIDES above.
 */
function deriveDest(templateRelPath: string): string {
	const override = DEST_OVERRIDES[templateRelPath];
	if (override) return override;

	const parts = templateRelPath.split("/");
	const scope = parts[0] ?? "";

	if (parts.length === 2) {
		return parts[1] ?? "";
	}

	const rest = parts.slice(1).join("/");
	return `.${scope}/${rest}`;
}

/**
 * Features that support IDE-specific header files prepended to common body.
 * Header files live in templates/<ide>/<feature>/<filename>.
 */
const HEADER_FEATURES = new Set(["agents", "commands"]);

/**
 * Check if there's an IDE-specific header file for a feature file.
 * Returns the header path if found, undefined otherwise.
 */
function getFeatureHeaderPath(
	templatesDir: string,
	ide: string,
	feature: string,
	fileName: string,
): string | undefined {
	const headerPath = join(templatesDir, ide, feature, fileName);
	if (existsSync(headerPath)) {
		return headerPath;
	}
	return undefined;
}

/** Header files are merged into other templates, never installed themselves. */
const isInstallable = (file: string): boolean => !file.endsWith(".header.md");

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
	templatesDir: string = TEMPLATES_DIR,
): TemplateEntry[] {
	const entries: TemplateEntry[] = [];
	const seen = new Set<string>();

	for (const ide of ides) {
		const ideDir = join(templatesDir, ide);
		if (!existsSync(ideDir)) continue;

		// 0. Shared instructions body, once per IDE (logical key <ide>/yes-my-lord.md)
		const instructionsSrc = join(templatesDir, "common", INSTRUCTIONS_FILE);
		if (existsSync(instructionsSrc)) {
			const key = `${ide}/${INSTRUCTIONS_FILE}`;
			const dest = deriveDest(key);
			if (!seen.has(dest)) {
				seen.add(dest);
				const entry: TemplateEntry = { key, dest, srcPath: instructionsSrc };
				const headerPath = join(ideDir, INSTRUCTIONS_HEADER);
				if (existsSync(headerPath)) entry.headerPath = headerPath;
				entries.push(entry);
			}
		}

		// 1. Always include root-level files (e.g. CLAUDE.md, .mcp.json); *.header.md never installed
		const rootFiles = readdirSync(ideDir).filter(
			(f) => isInstallable(f) && statSync(join(ideDir, f)).isFile(),
		);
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
			const featureDirs = [join(templatesDir, "common", feature), join(templatesDir, ide, feature)];

			for (const featureDir of featureDirs) {
				if (!existsSync(featureDir)) continue;

				// Special handling for plugin feature - copy entire plugin directories
				if (feature === "plugin") {
					// Get plugin directories
					const plugins = readdirSync(featureDir, { withFileTypes: true })
						.filter((d) => d.isDirectory())
						.map((d) => d.name);

					for (const pluginName of plugins) {
						// If specific plugins were selected, filter
						if (allowed && !allowed.includes(pluginName)) continue;

						const pluginDir = join(featureDir, pluginName);
						const pluginGlob = new Glob("**/*");

						// Copy all files within the plugin directory
						for (const match of pluginGlob.scanSync({ cwd: pluginDir, onlyFiles: true })) {
							if (!isInstallable(match)) continue;
							const key = `${ide}/${feature}/${pluginName}/${match}`;
							const dest = deriveDest(key);

							if (!seen.has(dest)) {
								seen.add(dest);
								entries.push({
									key,
									dest,
									srcPath: join(pluginDir, match),
								});
							}
						}
					}
					continue;
				}

				const glob = new Glob("**/*");

				for (const match of glob.scanSync({ cwd: featureDir, onlyFiles: true })) {
					// If specific files were selected for this feature, filter
					if (allowed && !allowed.includes(match)) continue;
					if (!isInstallable(match)) continue;

					// Use IDE prefix for dest so common files land under .<ide>/
					const key = `${ide}/${feature}/${match}`;
					const dest = deriveDest(key);

					// Deduplicate by dest path — IDE-specific overrides common
					if (!seen.has(dest)) {
						seen.add(dest);

						// Check if this file needs an IDE-specific header
						const entry: TemplateEntry = {
							key,
							dest,
							srcPath: join(featureDir, match),
						};

						// If this is from common/ and the feature supports headers, check for IDE-specific header
						if (HEADER_FEATURES.has(feature) && featureDir.includes("/common/")) {
							const headerPath = getFeatureHeaderPath(templatesDir, ide, feature, match);
							if (headerPath) {
								entry.headerPath = headerPath;
							}
						}

						entries.push(entry);
					}
				}
			}
		}
	}

	return entries;
}
