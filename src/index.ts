#!/usr/bin/env bun
import * as p from "@clack/prompts";
import { createCli } from "./cli.ts";
import { install } from "./core/installer.ts";
import { getAllPresets, getPreset, savePreset } from "./presets/index.ts";
import type { UserConfig } from "./types";
import { detectLanguage } from "./utils/detect.ts";
import { runAddWizard, runEditWizard, runWizard } from "./wizard.ts";

async function main() {
	const { flags } = createCli();

	// --edit: create/edit a preset via wizard
	if (flags.edit) {
		const existing = getPreset(flags.edit);
		const preset = await runEditWizard(flags.edit, existing);
		const path = savePreset(flags.edit, preset);
		p.outro(`Preset saved to ${path}`);
		return;
	}

	let config: UserConfig;

	if (flags.add) {
		// --add <feature>: pick individual files from a single feature
		config = await runAddWizard(flags.add, { langs: flags.langs });
		config.dryRun = flags.dryRun;
		config.force = flags.force;
	} else if (flags.preset) {
		const preset = getPreset(flags.preset);
		if (!preset) {
			const available = Object.keys(getAllPresets()).join(", ");
			p.log.error(`Unknown preset: "${flags.preset}". Available: ${available}`);
			process.exit(1);
		}

		if (flags.yes) {
			// --preset with -y: skip wizard, use preset as-is
			p.intro("yes-my-lord");
			p.log.info(`Using preset: ${preset.name} — ${preset.description}`);
			config = {
				...preset.config,
				dryRun: flags.dryRun,
				force: flags.force,
			};
		} else {
			// --preset without -y: pre-fill wizard, let user adjust
			config = await runWizard(preset.config);
			config.dryRun = flags.dryRun;
			config.force = flags.force;
		}
	} else if (flags.yes) {
		// -y without preset: non-interactive with defaults
		p.intro("yes-my-lord");
		config = {
			langs: flags.langs ?? [detectLanguage()],
			ides: flags.ides ?? ["claude", "opencode"],
			features: flags.features ?? ["rules", "skills", "hooks"],
			scope: flags.global ? "global" : "local",
			dryRun: flags.dryRun,
			force: flags.force,
		};
	} else {
		// Interactive wizard
		config = await runWizard({
			langs: flags.langs,
			scope: flags.global ? "global" : undefined,
		});
		config.dryRun = flags.dryRun;
		config.force = flags.force;
	}

	if (flags.global) {
		config.scope = "global";
	}

	config.prune = !flags.add;

	const start = performance.now();
	const count = await install(config);
	const elapsed = ((performance.now() - start) / 1000).toFixed(1);

	if (count > 0) {
		p.outro(`Scaffolded ${count} file${count === 1 ? "" : "s"} in ${elapsed}s`);
	} else {
		p.outro("No files were written.");
	}
}

main().catch((err) => {
	p.log.error(String(err));
	process.exit(1);
});
