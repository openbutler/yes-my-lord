/**
 * Strip comments from JSONC (JSON with Comments) content.
 * Properly handles comments without breaking URLs that contain //
 */
export function stripJsonComments(content: string): string {
	let result = "";
	let inString = false;
	let stringChar = "";
	let i = 0;

	while (i < content.length) {
		const char = content[i];
		const nextChar = content[i + 1];

		if (!inString) {
			// Check for string start
			if (char === '"' || char === "'") {
				inString = true;
				stringChar = char;
				result += char;
				i++;
			} else if (char === "/" && nextChar === "/") {
				// Single-line comment - skip to end of line
				while (i < content.length && content[i] !== "\n") {
					i++;
				}
			} else if (char === "/" && nextChar === "*") {
				// Multi-line comment - skip to */
				i += 2;
				while (i < content.length && !(content[i] === "*" && content[i + 1] === "/")) {
					i++;
				}
				i += 2; // Skip */
			} else {
				result += char;
				i++;
			}
		} else {
			// Inside a string
			result += char;
			if (char === "\\") {
				// Escaped character - include next char too
				i++;
				if (i < content.length) {
					result += content[i];
				}
				i++;
			} else if (char === stringChar) {
				// End of string
				inString = false;
				stringChar = "";
				i++;
			} else {
				i++;
			}
		}
	}

	return result;
}
