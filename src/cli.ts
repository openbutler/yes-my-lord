import { Command } from "commander";
import type { Language } from "./types";

export interface CliFlags {
	preset?: string;
	edit?: string;
	add?: string;
	dryRun: boolean;
	force: boolean;
	skipExisting: boolean;
	global: boolean;
	yes: boolean;
	langs?: Language[];
	ides?: string[];
	features?: string[];
	scope?: string;
}

export function createCli(): { flags: CliFlags; args: string[] } {
	const program = new Command()
		.name("yes-my-lord")
		.description(
			"Scaffold production-ready AI agent configs for Claude Code, VS Code + Copilot, and OpenCode",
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
		.option("--skip-existing", "Skip all existing files without prompting", false)
		.option("-g, --global", "Install to global IDE config directories", false)
		.option("-y, --yes", "Accept all defaults (non-interactive)", false)
		.option(
			"-l, --langs <languages...>",
			"Project languages (typescript, python, rust, go, generic)",
		)
		.option("-i, --ides <ides...>", "IDEs to configure (claude, vscode, opencode)")
		.option(
			"--features <features...>",
			"Features to include (rules, skills, hooks, agents, settings)",
		)
		.option("--scope <scope>", "Install scope: local or global")
		.parse();

	const opts = program.opts();

	return {
		flags: {
			preset: opts.preset,
			edit: opts.edit,
			add: opts.add,
			dryRun: opts.dryRun,
			force: opts.force,
			skipExisting: opts.skipExisting,
			global: opts.global,
			yes: opts.yes,
			langs: opts.langs as Language[] | undefined,
			ides: opts.ides as string[] | undefined,
			features: opts.features as string[] | undefined,
			scope: opts.scope as string | undefined,
		},
		args: program.args,
	};
}
