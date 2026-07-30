import { describe, expect, test } from "bun:test";
import { stripJsonComments, stripTrailingCommas } from "./jsonc.ts";

describe("stripJsonComments", () => {
	test("preserves URLs inside strings", () => {
		const content = '{"url":"https://example.com/path"}';

		expect(stripJsonComments(content)).toBe(content);
	});
});

describe("stripTrailingCommas", () => {
	test("removes trailing commas before closing braces and brackets", () => {
		const content = '{"a": 1, "b": [1, 2,],}';

		expect(stripTrailingCommas(content)).toBe('{"a": 1, "b": [1, 2]}');
	});

	test("removes multiline trailing commas in nested structures", () => {
		const content = `{
			"a": {
				"b": [
					1,
					2,
				],
			},
		}`;

		expect(() => JSON.parse(stripTrailingCommas(content))).not.toThrow();
	});

	test("keeps commas inside strings", () => {
		const content = '{"text":"a,b,",}';

		expect(stripTrailingCommas(content)).toBe('{"text":"a,b,"}');
	});

	test("keeps escaped quotes and backslashes inside strings", () => {
		const content = '{"text":"\\\\ path, and \\\"quote\\\"",}';

		expect(stripTrailingCommas(content)).toBe('{"text":"\\\\ path, and \\\"quote\\\""}');
	});

	test("makes shipped opencode template parseable after comment stripping", async () => {
		const template = await Bun.file("src/templates/opencode/opencode.jsonc").text();
		const json = stripTrailingCommas(stripJsonComments(template));

		expect(() => JSON.parse(json)).not.toThrow();
	});
});
