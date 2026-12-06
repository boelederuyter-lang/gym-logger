import type { Equipment } from './exercises';
import { getSettings, type Settings } from '../settings';

export interface ExerciseDefaults {
  sets: number;
  reps: number;
  rest: number;
}

/**
 * Starting sets, reps and rest when an exercise is added to a workout or program.
 * Your own choices in Settings win; core exercises keep their own reps (15 reps of a plank
 * or crunch makes more sense than 5).
 */
export function defaultsFor(
  ex: { muscle: string; equipment: Equipment },
  settings: Pick<Settings, 'defaultSets' | 'defaultReps' | 'defaultRest'> = getSettings(),
): ExerciseDefaults {
  const base = appDefaults(ex);
  const core = ex.muscle === 'Core' || ex.muscle === 'Hele lichaam';
  return {
    sets: settings.defaultSets ?? base.sets,
    reps: (!core && settings.defaultReps) || base.reps,
    rest: settings.defaultRest ?? base.rest,
  };
}

/** The app's own choice per exercise type. */
function appDefaults(ex: { muscle: string; equipment: Equipment }): ExerciseDefaults {
  if (ex.muscle === 'Core' || ex.muscle === 'Hele lichaam') return { sets: 3, reps: 15, rest: 60 };
  if (ex.equipment === 'barbell') return { sets: 3, reps: 8, rest: 150 };
  if (ex.equipment === 'machine' || ex.equipment === 'cable') return { sets: 3, reps: 12, rest: 90 };
  return { sets: 3, reps: 10, rest: 90 };
}
