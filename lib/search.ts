/** Normaliza texto para busca (minúsculas, sem acentos). */
export function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();
}

export function matchesQuery(
  query: string,
  ...fields: Array<string | undefined>
): boolean {
  const q = normalizeSearch(query);
  if (!q) return true;
  return fields.some((field) => field && normalizeSearch(field).includes(q));
}
