export function normalizeSearchText(value) {
	return (value || "")
		.toString()
		.toLowerCase()
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.replace(/\s+/g, " ")
		.trim();
}

function entryText(entry, locale) {
	const title = entry.title?.[locale] ?? entry.title?.en ?? "";
	const body = entry.body?.[locale] ?? entry.body?.en ?? "";
	return `${title} ${body}`;
}

export function searchManual(sections, query, locale = "en") {
	const tokens = normalizeSearchText(query).split(" ").filter(Boolean);
	if (tokens.length === 0) return sections;
	return sections
		.map(section => {
			const sectionText = normalizeSearchText(`${section.title?.[locale] ?? section.title?.en ?? ""} ${section.id}`);
			const entries = (section.entries ?? []).filter(entry => {
				const text = `${sectionText} ${normalizeSearchText(entryText(entry, locale))}`;
				return tokens.every(token => text.includes(token));
			});
			return {...section, entries};
		})
		.filter(section => section.entries.length > 0);
}

export function countManualEntries(sections) {
	return sections.reduce((total, section) => total + (section.entries?.length ?? 0), 0);
}
