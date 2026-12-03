const DIACRITICS = /[\u0300-\u036f]/g;

/** Lowercases and strips accents so "jose" matches "José". */
function normalizeText(text: string): string {
  return text.normalize('NFD').replace(DIACRITICS, '').toLowerCase().trim();
}

/** True when the query is empty or any of the fields contains it. */
export function matchesQuery(query: string, fields: readonly (string | undefined)[]): boolean {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return true;
  return fields.some((field) => field !== undefined && normalizeText(field).includes(normalizedQuery));
}

export function pluralize(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
