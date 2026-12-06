import { useEffect, useState } from 'react';

export type Theme = 'auto' | 'light' | 'dark';

export interface Settings {
  barWeight: number; // empty barbell in kg
  weightStep: number; // smallest weight increment in kg
  restBeep: boolean; // beep when the rest timer ends
  restAuto: boolean; // start the rest timer when a set is ticked off
  vibrate: boolean; // haptics at a record and when rest is over
  keepAwake: boolean; // keep the screen on during a workout
  theme: Theme;
  // Starting values for exercises you add yourself; null = the app picks per exercise.
  defaultSets: number | null;
  defaultReps: number | null;
  defaultRest: number | null; // seconds
  lastBackupAt?: number;
  backupSnoozedUntil?: number;
}

export const DEFAULTS: Settings = {
  barWeight: 20,
  weightStep: 2.5,
  restBeep: true,
  restAuto: true,
  vibrate: true,
  keepAwake: true,
  theme: 'auto',
  defaultSets: null,
  defaultReps: null,
  defaultRest: null,
};
const KEY = 'gym-logger-settings';

function load(): Settings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return DEFAULTS;
  }
}

const listeners = new Set<(s: Settings) => void>();
let current = load();

export function getSettings(): Settings {
  return current;
}

export function setSettings(patch: Partial<Settings>) {
  current = { ...current, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // storage unavailable; keep in memory only
  }
  listeners.forEach((l) => l(current));
}

/** Calls `fn` after every change; returns a function that stops listening. */
export function onSettings(fn: (s: Settings) => void): () => void {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

export function useSettings(): Settings {
  const [s, setS] = useState(current);
  useEffect(() => {
    listeners.add(setS);
    return () => void listeners.delete(setS);
  }, []);
  return s;
}
