/**
 * Build compiled binaries for all platforms using `bun build --compile`.
 */

import { mkdirSync } from "node:fs";
import { $ } from "bun";

const TARGETS = [
	"bun-linux-x64",
	"bun-linux-arm64",
	"bun-darwin-x64",
	"bun-darwin-arm64",
	"bun-windows-x64",
] as const;

mkdirSync("dist", { recursive: true });

for (const target of TARGETS) {
	const suffix = target.includes("windows") ? ".exe" : "";
	const outName = `dist/yes-my-lord-${target.replace("bun-", "")}${suffix}`;
	console.log(`Building ${outName}...`);
	await $`bun build --compile --target=${target} src/index.ts --outfile ${outName}`;
}

console.log("Done! Binaries in dist/");
