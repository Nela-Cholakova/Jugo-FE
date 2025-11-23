/**
 * Turn a backend-provided base64 string into a usable image src.
 * Example: to display a crop, do <img src={toDataSrc(crop.base64)} />
 * @param {string} b64
 * @returns {string}
 */
export function toDataSrc(b64) {
	if (!b64) return "";
	if (b64.startsWith("data:")) return b64;
	return `data:image/png;base64,${b64}`;
}

/**
 * Format rule-checker style objects into a flat list of messages.
 * @param {object} rule
 * @returns {string[]}
 */
export function formatRuleMessages(rule) {
	if (!rule) return [];
	const out = [];
	if (rule.summary) out.push(rule.summary);
	if (rule.details && Array.isArray(rule.details)) {
		for (const d of rule.details) {
			if (typeof d === "string") out.push(d);
			else if (d?.message) out.push(d.message);
		}
	}
	return out;
}
