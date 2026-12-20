// Routine discovery (#2108): search is by name, without caring about case, accents or extra spaces.
// It only filters the list in the UI; routine ids, order and folders stay exactly as they are.
export const routineSearchKey = value => String(value ?? '').normalize('NFKD').replace(/\p{M}+/gu, '')
  .toLowerCase().replace(/\s+/g, ' ').trim()

export function filterRoutines(list, query) {
  const q = routineSearchKey(query)
  if (!q) return list || []
  return (list || []).filter(r => routineSearchKey(r?.name).includes(q))
}
