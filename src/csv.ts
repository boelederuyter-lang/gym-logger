import { db } from './db';
import { tr } from './i18n';

/** Puts quotes around a value when it contains a comma, quote or line break. */
function cell(v: string | number | undefined | null): string {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * All finished sets as a spreadsheet (one row per set), for Numbers, Excel or Google Sheets.
 * Numbers use a point as the decimal sign, which every spreadsheet understands in a CSV.
 */
export async function exportCsv(): Promise<string> {
  const [workouts, sets, exercises] = await Promise.all([
    db.workouts.orderBy('startedAt').toArray(),
    db.sets.toArray(),
    db.exercises.toArray(),
  ]);
  const names = new Map(exercises.map((e) => [e.id, e.name]));
  const header = [
    tr('Datum', 'Date'),
    'Workout',
    tr('Oefening', 'Exercise'),
    'Set',
    tr('Warming-up', 'Warm-up'),
    tr('Gewicht (kg)', 'Weight (kg)'),
    'Reps',
    'RPE',
    'PR',
    tr('Duur (min)', 'Duration (min)'),
  ];
  const rows = [header.map(cell).join(',')];
  for (const w of workouts) {
    if (!w.endedAt) continue;
    const date = new Date(w.startedAt);
    const day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const minutes = Math.round((w.endedAt - w.startedAt) / 60000);
    const mine = sets.filter((s) => s.workoutId === w.id && s.done);
    for (const exId of w.exerciseIds) {
      let n = 0;
      for (const s of mine.filter((x) => x.exerciseId === exId).sort((a, b) => a.order - b.order)) {
        n += s.warmup ? 0 : 1;
        rows.push(
          [
            day,
            w.name,
            names.get(exId) ?? '?',
            s.warmup ? 'W' : n,
            s.warmup ? tr('ja', 'yes') : '',
            s.weight ?? '',
            s.reps ?? '',
            s.rpe ?? '',
            s.pr ? 'PR' : '',
            minutes,
          ]
            .map(cell)
            .join(','),
        );
      }
    }
  }
  return rows.join('\n') + '\n';
}
