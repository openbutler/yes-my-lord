import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Language } from "../types";

const MARKERS: [string, Language][] = [
	["package.json", "typescript"],
	["tsconfig.json", "typescript"],
	["pyproject.toml", "python"],
	["requirements.txt", "python"],
	["Cargo.toml", "rust"],
	["go.mod", "go"],
];

/**
 * Auto-detect project language from marker files in the given directory.
 */
export function detectLanguage(dir: string = process.cwd()): Language {
	for (const [file, lang] of MARKERS) {
		if (existsSync(join(dir, file))) return lang;
	}
	return "generic";
}
