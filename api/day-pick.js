// What a date was given by hand (the day sheet's per-date override), one routine or several.
// S.dayPlan[iso] stays the single string every app version reads (the first id); S.dayPlanIds[iso]
// holds the whole list and counts only while its first id is still dayPlan[iso].
const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v)

export function dayPickList(S, iso) {
  const ov = isMap(S?.dayPlan) ? S.dayPlan[iso] : undefined
  if (typeof ov !== 'string' || !ov || ov === 'rest') return null
  const raw = isMap(S?.dayPlanIds) ? S.dayPlanIds[iso] : undefined
  if (!Array.isArray(raw) || raw[0] !== ov) return null
  const ids = [...new Set(raw.filter(x => typeof x === 'string' && !!x && x !== 'rest'))]
  return ids.length > 1 ? ids : null
}

export function dayPick(S, iso) {
  const list = dayPickList(S, iso)
  if (list) return list
  const ov = isMap(S?.dayPlan) ? S.dayPlan[iso] : undefined
  return typeof ov === 'string' && ov && ov !== 'rest' ? [ov] : []
}

export function dayPicks(S) {
  return Object.keys(isMap(S?.dayPlan) ? S.dayPlan : {}).map(iso => [iso, dayPick(S, iso)]).filter(([, ids]) => ids.length > 0)
}

export function tidyDayPlanIds(s) {
  if (!isMap(s.dayPlanIds)) { if ('dayPlanIds' in s) delete s.dayPlanIds; return }
  for (const iso of Object.keys(s.dayPlanIds)) if (!dayPickList(s, iso)) delete s.dayPlanIds[iso]
  if (!Object.keys(s.dayPlanIds).length) delete s.dayPlanIds
}

export function setDayPick(s, iso, pick) {
  const ids = pick === 'rest' ? [] : [...new Set((pick || []).filter(x => typeof x === 'string' && x && x !== 'rest'))]
  const plan = isMap(s.dayPlan) ? s.dayPlan : (s.dayPlan = {})
  if (pick === 'rest') plan[iso] = 'rest'
  else if (ids.length) plan[iso] = ids[0]
  else delete plan[iso]
  if (ids.length > 1) {
    const lists = isMap(s.dayPlanIds) ? s.dayPlanIds : (s.dayPlanIds = {})
    lists[iso] = ids
  } else if (isMap(s.dayPlanIds)) delete s.dayPlanIds[iso]
  tidyDayPlanIds(s)
}
