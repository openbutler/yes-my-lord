import { homedir } from "node:os";
import { join } from "node:path";
import type { Scope } from "../types";

const GLOBAL_BASES: Record<string, string> = {
	claude: ".claude",
	opencode: ".config/opencode",
	vscode: ".vscode",
};

/**
 * Resolve the base directory for a given IDE and scope.
 * Local = current working directory.
 * Global base depends on the IDE (e.g. ~/.claude, ~/.config/opencode).
 */
export function resolveBase(ide: string, scope: Scope): string {
	if (scope === "global") {
		return join(homedir(), GLOBAL_BASES[ide] ?? `.${ide}`);
	}
	return process.cwd();
}
