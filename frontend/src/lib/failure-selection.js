// Which of an exercise's sets are planned to failure. A slot says it two ways: lastToFailure
// ("Last set to failure") and failureSets, which names all sets or the 1-based set numbers.
// failureSets wins over a flag left beside it.
const MAX_ROWS = 50

export function failureSetsOf(cfg) {
  const value = cfg?.failureSets ?? (cfg?.lastToFailure === true ? 'last' : [])
  if (value === 'all' || value === 'last') return value
  if (!Array.isArray(value)) return []
  const sets = value.filter(n => Number.isInteger(n) && n >= 1 && n <= MAX_ROWS)
  return [...new Set(sets)].sort((a, b) => a - b)
}

export function hasFailurePlan(cfg) {
  const selection = failureSetsOf(cfg)
  return typeof selection === 'string' || selection.length > 0
}

export function failureSetSelected(cfg, index, count) {
  if (index < 0 || index >= count) return false
  const selection = failureSetsOf(cfg)
  if (selection === 'all') return true
  if (selection === 'last') return index === count - 1
  return selection.includes(index + 1)
}

export function failureSuffix(cfg, count) {
  const marks = Array.from({ length: Math.max(0, count) }, (_, i) => failureSetSelected(cfg, i, count))
  return marks.some(Boolean) ? (marks.every(Boolean) ? '+' : '(+)') : ''
}

export function failureFieldsOf(selection, count = MAX_ROWS) {
  if (selection === 'last') return { lastToFailure: true }
  if (selection === 'all') return { failureSets: 'all' }
  const sets = (selection || []).filter(n => n <= count)
  return sets.length ? { failureSets: sets } : {}
}
