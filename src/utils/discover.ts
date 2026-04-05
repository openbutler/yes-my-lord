import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { Glob } from "bun";

/** Directory where all templates live */
export const TEMPLATES_DIR = join(import.meta.dir, "..", "templates");

/** Nice display labels for known IDEs. Unknown ones get title-cased. */
const IDE_LABELS: Record<string, string> = {
	claude: "Claude Code",
	vscode: "VS Code + Copilot",
	opencode: "OpenCode",
};

/**
 * Scan src/templates/ to discover available IDEs.
 * Each subdirectory is an IDE.
 */
export function discoverIDEs(): string[] {
	return readdirSync(TEMPLATES_DIR, { withFileTypes: true })
		.filter((d) => d.isDirectory() && d.name !== "common")
		.map((d) => d.name);
}

/**
 * Scan src/templates/<ide>/ to discover available features for an IDE.
 * Each subdirectory under an IDE is a feature.
 */
export function discoverFeatures(ide: string): string[] {
	const ideDir = join(TEMPLATES_DIR, ide);
	return readdirSync(ideDir, { withFileTypes: true })
		.filter((d) => d.isDirectory())
		.map((d) => d.name);
}

/**
 * Get all unique features across the given IDEs.
 */
export function discoverAllFeatures(ides: string[]): string[] {
	const features = new Set<string>();
	// Include common features available to all IDEs
	for (const f of discoverFeatures("common")) {
		features.add(f);
	}
	for (const ide of ides) {
		for (const f of discoverFeatures(ide)) {
			features.add(f);
		}
	}
	return [...features];
}

/** Features where users can pick individual files */
const SELECTABLE_FEATURES = new Set(["skills", "agents", "commands", "plugin"]);

export function isSelectableFeature(feature: string): boolean {
	return SELECTABLE_FEATURES.has(feature);
}

/**
 * Discover individual template files for a given IDE + feature.
 * Returns relative file paths within that feature dir.
 * For "plugin" feature, returns plugin folder names instead of individual files.
 */
export function discoverFiles(ide: string, feature: string): string[] {
	const featureDir = join(TEMPLATES_DIR, ide, feature);
	if (!existsSync(featureDir)) return [];
	
	// For plugin feature, return folder names instead of files
	if (feature === "plugin") {
		return readdirSync(featureDir, { withFileTypes: true })
			.filter((d) => d.isDirectory())
			.map((d) => d.name);
	}
	
	const glob = new Glob("**/*");
	return [...glob.scanSync({ cwd: featureDir, onlyFiles: true })];
}

/**
 * Discover all template files across multiple IDEs for a given feature.
 * Returns deduplicated file names.
 */
export function discoverAllFiles(ides: string[], feature: string): string[] {
	const files = new Set<string>();
	// Include common files available to all IDEs
	for (const f of discoverFiles("common", feature)) {
		files.add(f);
	}
	for (const ide of ides) {
		for (const f of discoverFiles(ide, feature)) {
			files.add(f);
		}
	}
	return [...files];
}

/**
 * Get a display label for an IDE. Falls back to title case.
 */
export function ideLabel(ide: string): string {
	return IDE_LABELS[ide] ?? ide.charAt(0).toUpperCase() + ide.slice(1);
}

/**
 * Get a display label for a feature. Falls back to title case.
 */
export function featureLabel(feature: string): string {
	const labels: Record<string, string> = {
		rules: "Rules",
		skills: "Skills",
		hooks: "Hooks",
		agents: "Agents",
		settings: "Settings",
		plugin: "Plugins",
	};
	return labels[feature] ?? feature.charAt(0).toUpperCase() + feature.slice(1);
}
