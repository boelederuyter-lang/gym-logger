import { db, type BodyWeight } from './db';
import { getProfiel, saveProfiel } from './coach/profileStore';

const DAY = 24 * 60 * 60 * 1000;

function sameDay(a: number, b: number) {
  return new Date(a).toDateString() === new Date(b).toDateString();
}

/**
 * Saves a weigh-in. A second weigh-in on the same day replaces the first. The coach profile
 * gets the new weight too, so bodyweight exercises and start weights stay right.
 */
export async function logBodyWeight(kg: number, now = Date.now()) {
  const today = (
    await db.bodyweights
      .where('date')
      .aboveOrEqual(now - DAY)
      .toArray()
  ).find((b) => sameDay(b.date, now));
  if (today) await db.bodyweights.update(today.id, { kg, date: now });
  else await db.bodyweights.add({ kg, date: now } as BodyWeight);
  const profiel = getProfiel();
  if (profiel) saveProfiel({ ...profiel, lichaamsgewicht: kg });
}

/**
 * How much your weight changed over the last `days` days: latest weigh-in minus the last one
 * from before that window. Null when there is nothing to compare with.
 */
export function weightChange(entries: Pick<BodyWeight, 'date' | 'kg'>[], days: number, now: number): number | null {
  const sorted = [...entries].sort((a, b) => a.date - b.date);
  const latest = sorted[sorted.length - 1];
  if (!latest) return null;
  const before = sorted.filter((e) => e.date <= now - days * DAY).pop() ?? (sorted.length > 1 ? sorted[0] : undefined);
  if (!before || before === latest) return null;
  return Math.round((latest.kg - before.kg) * 10) / 10;
}
