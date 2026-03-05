import { homedir } from "node:os";
import { join } from "node:path";
import type { Scope } from "../types";

/**
 * Resolve the base directory for a given IDE and scope.
 * Local = current working directory.
 * Global = ~/.<ide> (e.g. ~/.claude, ~/.cursor, ~/.devin, etc.)
 */
export function resolveBase(ide: string, scope: Scope): string {
	if (scope === "global") {
		return join(homedir(), `.${ide}`);
	}
	return process.cwd();
}
