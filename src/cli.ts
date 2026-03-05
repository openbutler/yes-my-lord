import { Command } from "commander";
import type { Language } from "./types";

export interface CliFlags {
	preset?: string;
	edit?: string;
	add?: string;
	dryRun: boolean;
	force: boolean;
	global: boolean;
	yes: boolean;
	lang?: Language;
}

export function createCli(): { flags: CliFlags; args: string[] } {
	const program = new Command()
		.name("yes-my-lord")
		.description(
			"Scaffold production-ready AI agent configs for Claude Code, Cursor, VS Code + Copilot, and OpenCode",
		)
		.version("0.1.0")
		.option(
			"-p, --preset <name>",
			"Use a predefined preset (pre-fills wizard, combine with -y to skip)",
		)
		.option("-e, --edit <name>", "Create or edit a preset via the wizard")
		.option("-a, --add <feature>", "Add individual templates from a feature (e.g. skills, rules)")
		.option("--dry-run", "Show what would be created without writing files", false)
		.option("-f, --force", "Overwrite existing files without prompting", false)
		.option("-g, --global", "Install to global IDE config directories", false)
		.option("-y, --yes", "Accept all defaults (non-interactive)", false)
		.option("-l, --lang <language>", "Project language (typescript, python, rust, go, generic)")
		.parse();

	const opts = program.opts();

	return {
		flags: {
			preset: opts.preset,
			edit: opts.edit,
			add: opts.add,
			dryRun: opts.dryRun,
			force: opts.force,
			global: opts.global,
			yes: opts.yes,
			lang: opts.lang as Language | undefined,
		},
		args: program.args,
	};
}
