import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { Preset } from "../types";

/** Directory for user-created preset JSON files */
const USER_PRESETS_DIR = join(import.meta.dir, "..", "..", "presets");

/** Built-in presets */
const BUILTIN_PRESETS: Record<string, Preset> = {
	"fullstack-ts": {
		name: "Fullstack TypeScript",
		description: "Claude Code + OpenCode with all features for a TS project",
		config: {
			langs: ["typescript"],
			ides: ["claude", "opencode"],
			features: ["rules", "skills", "hooks"],
			scope: "local",
		},
	},
	"python-ml": {
		name: "Python ML",
		description: "Claude Code + VS Code for Python / ML projects",
		config: {
			langs: ["python"],
			ides: ["claude", "vscode"],
			features: ["rules", "skills", "hooks"],
			scope: "local",
		},
	},
	minimal: {
		name: "Minimal",
		description: "Just Claude Code rules",
		config: {
			langs: ["generic"],
			ides: ["claude"],
			features: ["rules"],
			scope: "local",
		},
	},
	"all-ides": {
		name: "All IDEs",
		description: "Configure every supported IDE with rules",
		config: {
			langs: ["generic"],
			ides: ["claude", "vscode", "opencode"],
			features: ["rules"],
			scope: "local",
		},
	},
};

/**
 * Load user-created presets from the presets/ directory.
 */
function loadUserPresets(): Record<string, Preset> {
	if (!existsSync(USER_PRESETS_DIR)) return {};

	const presets: Record<string, Preset> = {};
	const files = readdirSync(USER_PRESETS_DIR).filter((f) => f.endsWith(".json"));

	for (const file of files) {
		const name = file.replace(/\.json$/, "");
		try {
			const raw = require(join(USER_PRESETS_DIR, file));
			presets[name] = raw as Preset;
		} catch {
			// Skip invalid JSON files
		}
	}

	return presets;
}

/**
 * Get all presets (built-in + user-created). User presets override built-in ones.
 */
export function getAllPresets(): Record<string, Preset> {
	return { ...BUILTIN_PRESETS, ...loadUserPresets() };
}

export function getPreset(name: string): Preset | undefined {
	return getAllPresets()[name];
}

export function listPresets(): { name: string; preset: Preset; isBuiltin: boolean }[] {
	const userPresets = loadUserPresets();
	const all = getAllPresets();
	return Object.entries(all).map(([name, preset]) => ({
		name,
		preset,
		isBuiltin: !(name in userPresets),
	}));
}

/**
 * Save a preset to the presets/ directory as JSON.
 */
export function savePreset(name: string, preset: Preset): string {
	mkdirSync(USER_PRESETS_DIR, { recursive: true });
	const path = join(USER_PRESETS_DIR, `${name}.json`);
	Bun.write(path, JSON.stringify(preset, null, "\t"));
	return path;
}
