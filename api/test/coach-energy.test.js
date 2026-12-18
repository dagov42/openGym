import test from 'node:test';
import assert from 'node:assert/strict';
import { tempData, sampleState, D } from './helpers.mjs';

tempData();
const { cleanEnergy, cleanEnergyGoal, cleanNutrition, weightTrend, rateStatus, energyContext } = await import('../coach/core/energy.js');
const payload = await import('../coach/core/payload.js');
const { handleFor } = await import('../coach/handle.js');
const { validateAdapt } = await import('../coach/core/validate.js');
const at = (d) => ({ kcal: 320, source: 'estimate', basis: 'active', method: 'met-v1', bodyKg: 80, weightSource: 'weigh-in' });

test('Coach energy snapshots are allowlisted and bounded', () => {
  assert.deepEqual(cleanEnergy(at('2026-12-17')), at('2026-12-17'));
  assert.equal(cleanEnergy({ ...at(), source: 'nope' }), null);
  assert.equal(cleanEnergy({ ...at(), kcal: -1 }), null);
  assert.deepEqual(cleanEnergyGoal({ sessionActiveKcal: 400, weeklyActiveKcal: -2 }), { sessionActiveKcal: 400, weeklyActiveKcal: null });
  assert.equal(cleanEnergyGoal({ sessionActiveKcal: 0 }), null);
});

test('weightTrend is the least-squares 21-day trend and can classify the corridor', () => {
  const dates = ['2026-11-28', '2026-12-01', '2026-12-04', '2026-12-07', '2026-12-10', '2026-12-13', '2026-12-16'];
  const bodyweight = dates.map((d, i) => ({ d, w: 82 - i * 0.15 }));
  const trend = weightTrend(bodyweight, '2026-12-18');
  assert.equal(trend.enough, true);
  assert.equal(trend.n, 7);
  assert.equal(trend.windowDays, 21);
  assert.ok(trend.perWeek < 0);
  assert.equal(rateStatus(trend, { dir: 'lose', by: 'w', lo: 0.25, hi: 0.75 }), 'in');
  assert.equal(rateStatus(trend, { dir: 'lose', by: 'w', lo: 0.05, hi: 0.1 }), 'fast');
  assert.equal(weightTrend(bodyweight.slice(0, 2), '2026-12-18').enough, false);
});

test('energyContext keeps missing snapshots null and averages only known active snapshots', () => {
  const S = {
    unit: 'kg', energyGoal: { sessionActiveKcal: 400, weeklyActiveKcal: null },
    workouts: [
      { id: 'a', d: '2026-12-17', energy: at() },
      { id: 'b', d: '2026-12-17' },
      { id: 'c', d: '2026-12-16', energy: { ...at(), kcal: 500, basis: 'total', source: 'health' } },
    ],
  };
  const ctx = energyContext(S, {
    asOf: '2026-12-18',
    nutrition: { source: 'opennutrition', asOf: 1797552000000, days: [{ date: '2026-12-17', kcal: 2300, partial: true }, { date: '2026-12-15', kcal: 2000, partial: false }] },
  });
  assert.equal(ctx.schema, 'opengym.energy-context.v1');
  assert.equal(ctx.window.days, 28);
  assert.equal(ctx.window.from, '2026-11-21');
  assert.deepEqual(ctx.targets, { sessionActiveKcal: 400, weeklyActiveKcal: null });
  assert.equal(ctx.training.workouts, 3);
  assert.equal(ctx.training.withEnergy, 2);
  assert.equal(ctx.training.withActiveEnergy, 1);
  assert.equal(ctx.training.activeKcal, 320);
  assert.equal(ctx.training.averageActiveKcal, 320);
  assert.equal(ctx.training.coverage, 'partial');
  const d17 = ctx.days.find(d => d.date === '2026-12-17');
  assert.equal(d17.workoutActiveKcal, null);
  assert.equal(d17.workoutEnergyStatus, 'partial');
  assert.equal('intakeMinusWorkoutActiveKcal' in d17, false);
  assert.equal(d17.nutritionStatus, 'partial');
  const d16 = ctx.days.find(d => d.date === '2026-12-16');
  assert.equal(d16.workoutActiveKcal, null);
  assert.equal(d16.workoutEnergyStatus, 'none');
  const d15 = ctx.days.find(d => d.date === '2026-12-15');
  assert.equal(d15.workoutEnergyStatus, 'no-workouts');
  assert.equal(d15.workoutActiveKcal, 0);
  assert.equal(d15.intakeMinusWorkoutActiveKcal, 2000);
  assert.equal(ctx.days.length, 28);
  assert.equal(ctx.nutrition.coverage.calendarDays, 28);
  assert.equal(ctx.nutrition.coverage.complete, 1);
  assert.equal(ctx.nutrition.coverage.partial, 1);
  assert.equal(ctx.nutrition.averages.days, 1);
  assert.equal(ctx.nutrition.averages.kcal, 2000);
});

test('cleanNutrition allowlists macros and averages only complete days', () => {
  const n = cleanNutrition({
    source: 'opennutrition', asOf: 1797552000000, stale: true, error: 'unreachable', url: 'https://secret', token: 'on_secret',
    days: [
      { date: '2026-12-17', kcal: 2300, protein: 130, carbs: 235, fat: 75, partial: false, note: 'secret meal', proteinMeals: 3, extra: 'x' },
      { date: '2026-12-18', kcal: 900, protein: 40, partial: true },
      { date: '2026-12-19', kcal: -5 },
    ],
  }, { from: '2026-12-01', to: '2026-12-28' });
  assert.equal(n.url, undefined);
  assert.equal(n.token, undefined);
  assert.equal(n.error, 'unreachable');
  assert.equal(n.stale, true);
  assert.equal(n.days[0].note, undefined);
  assert.equal(n.days[0].proteinMeals, undefined);
  assert.equal(n.days.length, 2);
  assert.deepEqual(n.coverage, { calendarDays: 28, logged: 2, complete: 1, partial: 1 });
  assert.equal(n.averages.days, 1);
  assert.equal(n.averages.kcal, 2300);
  assert.equal(n.averages.protein, 130);
});

test('payload only carries nutrition while the Coach food switch is on', () => {
  const raw = { source: 'opennutrition', asOf: 1797552000000, days: [{ date: D('2026-07-20'), kcal: 2300, protein: 130 }] };
  const S = sampleState({ coach: { ...sampleState().coach, share: { nutrition: true } } });
  const now = Date.parse(D('2026-07-21') + 'T12:00:00Z');
  const p = payload.build(S, { kind: 'review', handle: handleFor('u'), now, nutrition: raw });
  assert.equal(p.energyContext.nutrition.days.length, 1);
  assert.equal(p.energyContext.nutrition.days[0].kcal, 2300);

  S.coach.share.nutrition = false;
  const off = payload.build(S, { kind: 'review', handle: handleFor('u'), now, nutrition: raw });
  assert.equal(off.energyContext.nutrition, null);
});

test('payload carries energy on workouts, goals and the trend, with debrief pinned to its day', () => {
  const S = sampleState({
    energyGoal: { sessionActiveKcal: 400, weeklyActiveKcal: null },
    rateGoal: { dir: 'lose', by: 'w', lo: 0.25, hi: 0.75 },
  });
  S.workouts[0].energy = at();
  const day = D('2026-07-20'), next = D('2026-07-21');
  const p = payload.build(S, { kind: 'review', handle: handleFor('u'), now: Date.parse(next + 'T12:00:00Z') });
  assert.deepEqual(p.window.workouts.at(-1).energy, at());
  assert.deepEqual(p.energyContext.targets, { sessionActiveKcal: 400, weeklyActiveKcal: null });
  assert.equal(p.energyContext.asOf, next);
  assert.equal(p.energyContext.training.withEnergy, 1);
  assert.equal(p.bodyweight.rateGoal.dir, 'lose');
  assert.equal(p.bodyweight.trend.n, 2);

  const debrief = payload.build(S, { kind: 'debrief', handle: handleFor('u'), workoutId: 'w1', now: Date.parse(next + 'T12:00:00Z') });
  assert.equal(debrief.energyContext.asOf, day);
  assert.equal(debrief.session.energy.kcal, 320);
});

test('adapt can change cardio minutes but not turn strength into a fake kcal claim', () => {
  const today = { entries: [{ i: 0, id: '3666', sets: [{ min: 20, speed: 5, done: false }] }] };
  const cardio = validateAdapt({ coach_contract: 1, summary: 'Adjust the cardio.', changes: [
    { type: 'cardio', entry: 0, exId: '3666', min: 30, speed: 6, why: 'Makes the goal reachable.' },
  ] }, today);
  assert.equal(cardio.ok, true);
  assert.equal(cardio.proposal.changes[0].min, 30);
  assert.equal(cardio.proposal.changes[0].speed, 6);
  const strength = validateAdapt({ coach_contract: 1, summary: 'Try this.', changes: [
    { type: 'cardio', entry: 0, exId: '0001', min: 30, why: 'A kcal claim.' },
  ] }, { entries: [{ i: 0, id: '0001', sets: [{ w: 60, r: 8, done: false }] }] });
  assert.equal(strength.ok, false);
});

test('adapt payload carries only a bounded app-computed energy target', () => {
  const S = sampleState({ coach: { ...sampleState().coach, share: { nutrition: false } } });
  const today = { entries: [{ i: 0, id: '0001', target: { mode: 'reps' }, sets: [{ w: 20, r: 10, done: false }] }] };
  const p = payload.build(S, {
    kind: 'adapt', handle: handleFor('u'), today, focus: { entry: 0, reason: 'energy' },
    energyTarget: { targetKcal: 400, currentKcal: 210, currentMinutes: 25, maxMinutes: 180, bodyKg: 80, weightSource: 'weigh-in', url: 'secret' },
  });
  assert.deepEqual(p.focus.energyTarget, { targetKcal: 400, currentKcal: 210, currentMinutes: 25, maxMinutes: 180, bodyKg: 80, weightSource: 'weigh-in' });
  assert.equal(p.focus.reason, 'energy');
});
