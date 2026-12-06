import { describe, expect, it } from 'vitest';
import { defaultsFor } from '../library/defaults';

const none = { defaultSets: null, defaultReps: null, defaultRest: null };
const squat = { muscle: 'Benen', equipment: 'barbell' as const };
const plank = { muscle: 'Core', equipment: 'bodyweight' as const };

describe('defaultsFor', () => {
  it('kiest per oefening als alles op Auto staat', () => {
    expect(defaultsFor(squat, none)).toEqual({ sets: 3, reps: 8, rest: 150 });
    expect(defaultsFor(plank, none)).toEqual({ sets: 3, reps: 15, rest: 60 });
  });

  it('gebruikt je eigen keuzes uit de instellingen', () => {
    const mine = { defaultSets: 4, defaultReps: 10, defaultRest: 120 };
    expect(defaultsFor(squat, mine)).toEqual({ sets: 4, reps: 10, rest: 120 });
  });

  it('laat buikoefeningen hun eigen aantal reps houden', () => {
    const mine = { defaultSets: 4, defaultReps: 5, defaultRest: 90 };
    expect(defaultsFor(plank, mine)).toEqual({ sets: 4, reps: 15, rest: 90 });
  });

  it('mengt: alleen reps vast, de rest Auto', () => {
    expect(defaultsFor(squat, { ...none, defaultReps: 12 })).toEqual({ sets: 3, reps: 12, rest: 150 });
  });
});
