// Saved records without workouts or entries kept out of progression (#2138). Mirrors
// frontend/src/lib/counted-log.js countedPrs; the API image cannot import the frontend.
// An exercise logged twice keeps its record when either entry counted.
export function countedPrs(w) {
  const prs = Array.isArray(w?.prs) ? w.prs : []
  if (!prs.length) return prs
  const entries = Array.isArray(w?.entries) ? w.entries : []
  const out = prs.filter(id => {
    const own = entries.filter(e => e && e.id === id)
    return own.length === 0 || own.some(e => w?.excludeFromProgression !== true && e?.noProg !== true)
  })
  return out.length === prs.length ? prs : out
}
