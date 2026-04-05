export type Scope = "local" | "global";
export type Language = "typescript" | "python" | "rust" | "go" | "generic";

export interface UserConfig {
	langs: Language[];
	ides: string[];
	features: string[];
	scope: Scope;
	prune?: boolean;
	dryRun?: boolean;
	force?: boolean;
	skipExisting?: boolean;
	projectName?: string;
	/** Per-feature file selection. If set for a feature, only those files are installed. */
	selectedFiles?: Record<string, string[]>;
}

export interface TemplateEntry {
	/** Relative path within templates dir (e.g. "claude/rules/CLAUDE.md") */
	key: string;
	/** Destination path relative to project root (local) or home dir (global) */
	dest: string;
	/** Absolute path to the template source file on disk */
	srcPath: string;
	/** Optional: additional source files to combine (for agents with split headers) */
	headerPath?: string;
}

export interface Preset {
	name: string;
	description: string;
	config: Omit<UserConfig, "dryRun" | "force" | "skipExisting" | "projectName">;
}
