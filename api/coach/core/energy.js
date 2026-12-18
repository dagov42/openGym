// The Coach's view of saved active energy and the body-weight trend. Kept in the shared core so
// the server and the phone's own Coach build the same bounded context; no frontend imports.
const DAY = 86400000;
const SOURCES = new Set(['estimate', 'health', 'manual']);
const BASES = new Set(['active', 'total']);
const WEIGHT_SOURCES = new Set(['workout', 'weigh-in', 'fallback']);
const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v);
const num = v => (v === null || v === undefined || v === '' || typeof v === 'boolean' ? null : Number.isFinite(Number(v)) ? Number(v) : null);

function addDays(date, n) {
  const d = new Date(date + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** The allowlisted energy snapshot stored on a workout, or null for missing/junk. */
export function cleanEnergy(raw) {
  if (!isMap(raw)) return null;
  const kcal = num(raw.kcal);
  if (kcal == null || kcal < 0 || kcal > 100000 || !SOURCES.has(raw.source) || !BASES.has(raw.basis)) return null;
  const out = { kcal: Math.round(kcal), source: raw.source, basis: raw.basis };
  if (typeof raw.method === 'string' && raw.method.trim()) out.method = raw.method.trim().slice(0, 40);
  const kg = num(raw.bodyKg);
  if (kg != null && kg >= 20 && kg <= 400) out.bodyKg = kg;
  if (WEIGHT_SOURCES.has(raw.weightSource)) out.weightSource = raw.weightSource;
  return out;
}

/** A sane user energy goal, or null. The Coach never invents or writes this. */
export function cleanEnergyGoal(raw) {
  if (!isMap(raw)) return null;
  const session = num(raw.sessionActiveKcal), weekly = num(raw.weeklyActiveKcal);
  const s = session != null && session > 0 ? Math.round(session) : null;
  const w = weekly != null && weekly > 0 ? Math.round(weekly) : null;
  return s == null && w == null ? null : { sessionActiveKcal: s, weeklyActiveKcal: w };
}

const rateGoalOf = raw => {
  if (!isMap(raw) || !['lose', 'gain', 'hold'].includes(raw.dir)) return null;
  const lo = Math.abs(Number(raw.lo) || 0), hi = Math.abs(Number(raw.hi) || 0);
  const [a, b] = lo <= hi ? [lo, hi] : [hi, lo];
  if (!(b > 0)) return null;
  return { dir: raw.dir, by: raw.by === 'w' ? 'w' : '%', lo: a, hi: b };
};

/** The same least-squares 21-day rate the Stats card uses, with date strings as its axis. */
export function weightTrend(bodyweight, asOf) {
  const days = 21;
  const from = addDays(asOf, -(days - 1));
  const pts = (Array.isArray(bodyweight) ? bodyweight : [])
    .filter(b => b && b.d && b.d >= from && b.d <= asOf && Number(b.w) > 0)
    .map(b => ({ d: b.d, x: Date.parse(b.d + 'T12:00:00Z') / DAY, y: Number(b.w) }))
  const n = pts.length;
  const span = n ? Math.max(...pts.map(p => p.x)) - Math.min(...pts.map(p => p.x)) : 0;
  const base = { enough: false, n, windowDays: days };
  if (n < 6 || span < 9.5) return base;
  const mx = pts.reduce((s, p) => s + p.x, 0) / n, my = pts.reduce((s, p) => s + p.y, 0) / n;
  const den = pts.reduce((s, p) => s + (p.x - mx) ** 2, 0);
  if (!(den > 0)) return base;
  const perWeek = (pts.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0) / den) * 7;
  const pct = perWeek / my * 100;
  return { enough: true, n, windowDays: days, perWeek, pct };
}

/** The frontend rateStatus rules, over the values the payload carries. */
export function rateStatus(rate, goal) {
  if (!rate?.enough || !goal) return null;
  const c = goal.dir === 'hold' ? { dir: 'hold', by: goal.by, min: -goal.hi, max: goal.hi }
    : goal.dir === 'lose' ? { dir: 'lose', by: goal.by, min: -goal.hi, max: -goal.lo }
      : { dir: 'gain', by: goal.by, min: goal.lo, max: goal.hi };
  const v = c.by === 'w' ? rate.perWeek : rate.pct;
  const r = Math.round(v * 100) / 100;
  if (r >= c.min && r <= c.max) return 'in';
  if (c.dir === 'hold') return 'off';
  if (c.dir === 'lose') return r < c.min ? 'fast' : 'slow';
  return r > c.max ? 'fast' : 'slow';
}

/** bodyweight for the Coach: existing series plus the user's corridor and the current trend. */
export function bodyweightContext(S, asOf, series) {
  const goal = rateGoalOf(S?.rateGoal);
  const trend = weightTrend(S?.bodyweight, asOf);
  const status = rateStatus(trend, goal);
  return {
    goal: num(S?.targetW) ?? null,
    ...(S?.bwDaily === 'avg' || S?.bwDaily === 'last' ? { daily: S.bwDaily } : {}),
    series,
    ...(goal ? { rateGoal: goal } : {}),
    trend: { ...trend, unit: S?.unit === 'lb' ? 'lb' : 'kg', ...(status ? { status } : {}) },
  };
}

const nutritionStatusOf = (day) => (!day ? 'missing' : day.partial === true ? 'partial' : 'complete');

/** A bounded 28-day energy/nutrition window. Missing snapshots are never turned into zero. */
export function energyContext(S, { asOf, nutrition = null } = {}) {
  if (!asOf || !/^\d{4}-\d{2}-\d{2}$/.test(asOf)) return null;
  const days = 28;
  const from = addDays(asOf, -(days - 1));
  const workouts = (Array.isArray(S?.workouts) ? S.workouts : [])
    .filter(w => w && typeof w.d === 'string' && w.d >= from && w.d <= asOf);
  const byDay = new Map();
  for (const w of workouts) {
    if (!byDay.has(w.d)) byDay.set(w.d, []);
    byDay.get(w.d).push(cleanEnergy(w.energy));
  }
  const dates = Array.from({ length: days }, (_, i) => addDays(from, i));
  const nutDays = new Map();
  if (nutrition && Array.isArray(nutrition.days)) {
    for (const day of nutrition.days) {
      if (day && typeof day.date === 'string' && day.date >= from && day.date <= asOf) nutDays.set(day.date, day);
    }
  }
  const outDays = dates.map(date => {
    const rows = byDay.get(date) || [];
    const known = rows.filter(e => e && e.basis === 'active');
    const status = !rows.length ? 'no-workouts'
      : known.length === rows.length ? 'complete'
        : known.length ? 'partial' : 'none';
    const workoutActiveKcal = status === 'complete' ? known.reduce((n, e) => n + e.kcal, 0)
      : status === 'no-workouts' ? 0 : null;
    const intake = nutDays.get(date);
    const nutritionStatus = nutritionStatusOf(intake);
    const intakeKcal = intake && num(intake.kcal) != null ? Math.max(0, num(intake.kcal)) : null;
    const completeNutrition = nutritionStatus === 'complete' && intakeKcal != null;
    const remainder = completeNutrition && workoutActiveKcal != null
      && (status === 'complete' || status === 'no-workouts') ? intakeKcal - workoutActiveKcal : null;
    return {
      date, intakeKcal, workoutActiveKcal,
      ...(remainder != null ? { intakeMinusWorkoutActiveKcal: remainder } : {}),
      nutritionStatus, workoutEnergyStatus: status,
    };
  });
  const all = workouts.map(w => cleanEnergy(w.energy)).filter(Boolean);
  const active = all.filter(e => e.basis === 'active');
  const activeKcal = active.reduce((n, e) => n + e.kcal, 0);
  const targets = cleanEnergyGoal(S?.energyGoal) || { sessionActiveKcal: null, weeklyActiveKcal: null };
  return {
    schema: 'opengym.energy-context.v1',
    asOf, window: { from, to: asOf, days },
    targets,
    training: {
      workouts: workouts.length,
      withEnergy: all.length,
      withActiveEnergy: active.length,
      activeKcal,
      averageActiveKcal: active.length ? Math.round(activeKcal / active.length) : null,
      coverage: !workouts.length ? 'none' : active.length === workouts.length ? 'complete' : active.length ? 'partial' : 'none',
    },
    nutrition: nutrition || null,
    days: outDays,
  };
}
