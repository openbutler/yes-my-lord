/**
 * Simple {{var}} template renderer. No dependencies.
 */
export function render(template: string, vars: Record<string, string>): string {
	return template.replace(/\{\{(\w+)\}\}/g, (match: string, key: string) => {
		return key in vars ? (vars[key] ?? match) : match;
	});
}
