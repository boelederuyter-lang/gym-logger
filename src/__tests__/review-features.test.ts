import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db, endTime, exportData, finishWorkout, importData, type WorkoutSet } from '../db';
import { logBodyWeight, weightChange } from '../bodyweight';
import { exportCsv } from '../csv';

const H = 60 * 60 * 1000;
const DAY = 24 * H;
const t0 = new Date(2026, 10, 2, 18, 0).getTime();

beforeEach(async () => {
  await Promise.all([db.workouts.clear(), db.sets.clear(), db.bodyweights.clear()]);
});

describe('vergeten workout', () => {
  const sets = [
    { done: true, doneAt: t0 + 50 * 60_000 },
    { done: false, doneAt: undefined },
  ];

  it('eindigt gewoon nu als je net klaar bent', () => {
    expect(endTime({ startedAt: t0 }, sets, t0 + H)).toBe(t0 + H);
  });

  it('eindigt bij je laatste set als je hem uren later pas afrondt', () => {
    expect(endTime({ startedAt: t0 }, sets, t0 + 20 * H)).toBe(t0 + 50 * 60_000);
  });

  it('finishWorkout gebruikt die eindtijd', async () => {
    const id = await db.workouts.add({ name: 'Push', startedAt: t0, exerciseIds: [1] } as never);
    await db.sets.add({
      workoutId: id,
      exerciseId: 1,
      order: 0,
      weight: 60,
      reps: 8,
      done: true,
      doneAt: t0 + 40 * 60_000,
    } as WorkoutSet);
    await finishWorkout(id, t0 + 20 * H);
    expect((await db.workouts.get(id))!.endedAt).toBe(t0 + 40 * 60_000);
  });
});

describe('lichaamsgewicht', () => {
  it('vervangt een tweede meting op dezelfde dag', async () => {
    await logBodyWeight(80, t0);
    await logBodyWeight(79.5, t0 + H);
    await logBodyWeight(79, t0 + DAY);
    expect((await db.bodyweights.orderBy('date').toArray()).map((b) => b.kg)).toEqual([79.5, 79]);
  });

  it('berekent het verschil over 30 dagen', () => {
    const e = [
      { date: t0 - 40 * DAY, kg: 82 },
      { date: t0 - 10 * DAY, kg: 81 },
      { date: t0, kg: 80.4 },
    ];
    expect(weightChange(e, 30, t0)).toBe(-1.6);
    expect(weightChange([{ date: t0, kg: 80 }], 30, t0)).toBeNull();
    // Nog geen 30 dagen gemeten: vergelijk met de eerste meting
    expect(weightChange(e.slice(1), 30, t0)).toBe(-0.6);
  });

  it('gaat mee in de backup', async () => {
    await logBodyWeight(77, t0);
    const json = await exportData();
    await db.bodyweights.clear();
    await importData(json);
    expect((await db.bodyweights.toArray()).map((b) => b.kg)).toEqual([77]);
  });
});

describe('CSV-export', () => {
  it('geeft één regel per afgevinkte set, met warming-up apart', async () => {
    const ex = await db.exercises.add({
      name: 'Bench, flat',
      muscle: 'Borst',
      equipment: 'barbell',
      aliases: [],
    } as never);
    const id = await db.workouts.add({ name: 'Push', startedAt: t0, endedAt: t0 + H, exerciseIds: [ex] } as never);
    await db.sets.bulkAdd([
      { workoutId: id, exerciseId: ex, order: 0, weight: 20, reps: 10, done: true, warmup: true },
      { workoutId: id, exerciseId: ex, order: 1, weight: 62.5, reps: 8, done: true, rpe: 8 },
      { workoutId: id, exerciseId: ex, order: 2, weight: 62.5, reps: 7, done: true },
    ] as WorkoutSet[]);
    const lines = (await exportCsv()).trim().split('\n');
    expect(lines[0]).toBe('Datum,Workout,Oefening,Set,Warming-up,Gewicht (kg),Reps,RPE,PR,Duur (min)');
    expect(lines.slice(1)).toEqual([
      '2026-11-02,Push,"Bench, flat",W,ja,20,10,,,60',
      '2026-11-02,Push,"Bench, flat",1,,62.5,8,8,,60',
      '2026-11-02,Push,"Bench, flat",2,,62.5,7,,,60',
    ]);
  });
});
