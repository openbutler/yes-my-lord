import { existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import * as p from "@clack/prompts";

interface WriteOptions {
	force?: boolean;
	/** When true, prompt per-file for overwrite (one-by-one mode) */
	promptOverwrite?: boolean;
}

/**
 * Write a file to disk with overwrite prompting.
 * Returns true if the file was written, false if skipped.
 */
export async function safeWrite(
	path: string,
	content: string,
	opts: WriteOptions = {},
): Promise<boolean> {
	if (existsSync(path) && !opts.force) {
		if (!opts.promptOverwrite) {
			// No prompting and not forced — skip
			p.log.warn(`Skipped: ${path}`);
			return false;
		}
		const overwrite = await p.confirm({
			message: `Overwrite ${path}?`,
		});
		if (p.isCancel(overwrite) || !overwrite) {
			p.log.warn(`Skipped: ${path}`);
			return false;
		}
	}

	mkdirSync(dirname(path), { recursive: true });
	await Bun.write(path, content);
	return true;
}
