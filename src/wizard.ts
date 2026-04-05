import * as p from "@clack/prompts";
import type { Language, Preset, Scope, UserConfig } from "./types";
import { detectLanguage } from "./utils/detect.ts";
import {
	discoverAllFeatures,
	discoverAllFiles,
	discoverIDEs,
	featureLabel,
	ideLabel,
	isSelectableFeature,
} from "./utils/discover.ts";

const LANGUAGE_OPTIONS: { value: Language; label: string }[] = [
	{ value: "typescript", label: "TypeScript" },
	{ value: "python", label: "Python" },
	{ value: "rust", label: "Rust" },
	{ value: "go", label: "Go" },
	{ value: "generic", label: "Generic" },
];

function bail(value: unknown): void {
	if (p.isCancel(value)) {
		p.cancel("Cancelled.");
		process.exit(0);
	}
}

export async function runWizard(defaults?: Partial<UserConfig>): Promise<UserConfig> {
	p.intro("yes-my-lord");

	const langs = (await p.multiselect({
		message: "What type of project?",
		options: LANGUAGE_OPTIONS,
		initialValues: defaults?.langs ?? ["typescript"],
		required: true,
	})) as Language[];
	bail(langs);

	// Auto-discover available IDEs from templates folder
	const availableIDEs = discoverIDEs();
	const ideOptions = availableIDEs.map((ide) => ({ value: ide, label: ideLabel(ide) }));

	const ides = (await p.multiselect({
		message: "Which IDEs to configure?",
		options: ideOptions,
		initialValues: defaults?.ides ?? ["opencode"],
		required: true,
	})) as string[];
	bail(ides);

	// Auto-discover available features for the selected IDEs
	const availableFeatureNames = discoverAllFeatures(ides);
	const featureOptions = availableFeatureNames.map((f) => ({ value: f, label: featureLabel(f) }));

	const features = (await p.multiselect({
		message: "Select features:",
		options: featureOptions,
		initialValues: defaults?.features ?? availableFeatureNames.filter(f => f !== "plugin"),
		required: false,
	})) as string[];
	bail(features);

	// Per-file selection for selectable features (rules, skills, agents, commands)
	const selectedFiles = await promptFileSelection(ides, features, defaults?.selectedFiles);

	const scope = (await p.select({
		message: "Install scope?",
		options: [
			{ value: "local" as Scope, label: "Local (current directory)" },
			{ value: "global" as Scope, label: "Global (~/.claude, ~/.config/opencode, etc.)" },
		],
		initialValue: defaults?.scope ?? ("local" as Scope),
	})) as Scope;
	bail(scope);

	return {
		langs,
		ides,
		features,
		scope,
		selectedFiles: Object.keys(selectedFiles).length > 0 ? selectedFiles : undefined,
	};
}

/**
 * Prompt for individual file selection within selectable features.
 * Only shown when a feature has 2+ files.
 */
async function promptFileSelection(
	ides: string[],
	features: string[],
	defaults?: Record<string, string[]>,
): Promise<Record<string, string[]>> {
	const selectedFiles: Record<string, string[]> = {};

	for (const feature of features) {
		if (!isSelectableFeature(feature)) continue;

		const files = discoverAllFiles(ides, feature);
		if (files.length < 2) continue;

		const fileOptions = files.map((f) => ({ value: f, label: f }));

		const selected = (await p.multiselect({
			message: `Select ${featureLabel(feature).toLowerCase()} to include:`,
			options: fileOptions,
			initialValues: defaults?.[feature] ?? files,
			required: true,
		})) as string[];
		bail(selected);

		// Only store if user deselected something
		if (selected.length < files.length) {
			selectedFiles[feature] = selected;
		}
	}

	return selectedFiles;
}

/**
 * Prompt for the --add flow: pick individual files from a single feature.
 */
export async function runAddWizard(
	feature: string,
	defaults?: { ides?: string[]; langs?: Language[] },
): Promise<UserConfig> {
	p.intro("yes-my-lord");

	const detected = detectLanguage();

	// Auto-discover available IDEs that have this feature
	const availableIDEs = discoverIDEs().filter((ide) => {
		const files = discoverAllFiles([ide], feature);
		return files.length > 0;
	});

	if (availableIDEs.length === 0) {
		p.log.error(`No IDEs have templates for feature "${feature}".`);
		process.exit(1);
	}

	let ides: string[];
	if (availableIDEs.length === 1) {
		ides = availableIDEs;
		p.log.info(`IDE: ${ideLabel(ides[0] ?? "")}`);
	} else {
		const ideOptions = availableIDEs.map((ide) => ({ value: ide, label: ideLabel(ide) }));
		ides = (await p.multiselect({
			message: "Which IDEs?",
			options: ideOptions,
			initialValues: defaults?.ides ?? availableIDEs,
			required: true,
		})) as string[];
		bail(ides);
	}

	// Show individual files to pick
	const files = discoverAllFiles(ides, feature);
	const fileOptions = files.map((f) => ({ value: f, label: f }));

	const selected = (await p.multiselect({
		message: `Select ${featureLabel(feature).toLowerCase()} to add:`,
		options: fileOptions,
		initialValues: files,
		required: true,
	})) as string[];
	bail(selected);

	return {
		langs: defaults?.langs ?? [detected],
		ides,
		features: [feature],
		scope: "local",
		selectedFiles: { [feature]: selected },
	};
}

/**
 * Preset editor wizard — walks through all options and returns a Preset to save.
 */
export async function runEditWizard(presetName: string, existing?: Preset): Promise<Preset> {
	p.intro(`yes-my-lord — ${existing ? "editing" : "creating"} preset: ${presetName}`);

	const name = (await p.text({
		message: "Preset display name:",
		initialValue: existing?.name ?? presetName,
		validate: (v) => (v?.length === 0 ? "Name is required" : undefined),
	})) as string;
	bail(name);

	const description = (await p.text({
		message: "Description:",
		initialValue: existing?.description ?? "",
	})) as string;
	bail(description);

	const detected = detectLanguage();

	const langs = (await p.multiselect({
		message: "Default languages:",
		options: LANGUAGE_OPTIONS,
		initialValues: existing?.config.langs ?? [detected],
		required: true,
	})) as Language[];
	bail(langs);

	const availableIDEs = discoverIDEs();
	const ideOptions = availableIDEs.map((ide) => ({ value: ide, label: ideLabel(ide) }));

	const ides = (await p.multiselect({
		message: "IDEs to include:",
		options: ideOptions,
		initialValues: existing?.config.ides ?? [availableIDEs[0] ?? "claude"],
		required: true,
	})) as string[];
	bail(ides);

	const availableFeatureNames = discoverAllFeatures(ides);
	const featureOptions = availableFeatureNames.map((f) => ({ value: f, label: featureLabel(f) }));

	const features = (await p.multiselect({
		message: "Features to include:",
		options: featureOptions,
		initialValues: existing?.config.features ?? availableFeatureNames.filter(f => f !== "plugin"),
		required: false,
	})) as string[];
	bail(features);

	// Per-file selection
	const selectedFiles = await promptFileSelection(ides, features, existing?.config.selectedFiles);

	const scope = (await p.select({
		message: "Default scope:",
		options: [
			{ value: "local" as Scope, label: "Local (current directory)" },
			{ value: "global" as Scope, label: "Global (~/.claude, ~/.config/opencode, etc.)" },
		],
		initialValue: existing?.config.scope ?? ("local" as Scope),
	})) as Scope;
	bail(scope);

	return {
		name,
		description,
		config: {
			langs,
			ides,
			features,
			scope,
			selectedFiles: Object.keys(selectedFiles).length > 0 ? selectedFiles : undefined,
		},
	};
}
