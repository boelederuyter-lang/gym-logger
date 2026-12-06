import { useLiveQuery } from 'dexie-react-hooks';
import { Fragment, useEffect, useState } from 'react';
import {
  addExercisesToWorkout,
  addWarmupSets,
  db,
  deleteSet,
  deleteWorkout,
  duplicateSet,
  finishEdit,
  finishWorkout,
  previousSets,
  recomputePrs,
  remainingMinutes,
  removeExerciseFromWorkout,
  restFor,
  type CoachAdvies,
  type Exercise,
  type Workout,
  type WorkoutSet,
} from '../db';
import { ActionSheet, type Action } from '../components/ActionSheet';
import { ExerciseInfo } from '../components/ExerciseInfo';
import { ReplaceSheet, TimeSheet } from '../components/CoachSheets';
import { Icon } from '../components/Icon';
import { ExercisePicker } from '../components/ExercisePicker';
import { NoteBlock, NoteSheet } from '../components/NoteSheet';
import { ProgressSheet } from '../components/ProgressSheet';
import { RestBar } from '../components/RestBar';
import { RestSheet } from '../components/RestSheet';
import { Thumb } from '../components/Thumb';
import { fmtDuration, fmtRest, fmtSet, fmtWeight, parseNum } from '../format';
import { showPrBanner } from '../prBanner';
import { describePr } from '../prs';
import { startRest, stopRest } from '../restTimer';
import { useSettings } from '../settings';
import { showToast } from '../toast';
import { useNow } from '../useNow';
import { warmupSets } from '../warmup';
import { supersetInfo, toggleLink } from '../supersets';
import { locale, tr } from '../i18n';

interface Props {
  workout: Workout;
  onMinimize: () => void;
  onFinished: (workoutId: number) => void;
  /** Editing a finished workout: no timer, no rest, "Klaar" saves the changes. */
  editing?: boolean;
}

export function WorkoutScreen({ workout, onMinimize, onFinished, editing = false }: Props) {
  const now = useNow();
  const [picking, setPicking] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);
  const sets = useLiveQuery(() => db.sets.where('workoutId').equals(workout.id).toArray(), [workout.id]);
  const totalCount = sets?.length ?? 0;
  const doneCount = sets?.filter((s) => s.done).length ?? 0;
  const left = useLiveQuery(() => remainingMinutes(workout.id), [workout.id]) ?? 0;

  async function finish() {
    if (editing) {
      const open = (sets ?? []).filter((s) => !s.done).length;
      if (
        open > 0 &&
        !confirm(
          tr(
            `${open} set(s) zijn niet afgevinkt en worden niet bewaard. Opslaan?`,
            `${open} set(s) are not ticked off and won't be saved. Save?`,
          ),
        )
      )
        return;
      await finishEdit(workout.id);
      showToast(tr('Workout bijgewerkt', 'Workout updated'));
      onFinished(workout.id);
      return;
    }
    const all = sets ?? [];
    const done = all.filter((s) => s.done);
    if (done.length === 0) {
      if (
        confirm(
          tr(
            'Je hebt nog geen sets afgevinkt. Workout verwijderen?',
            "You haven't ticked off any sets. Delete workout?",
          ),
        )
      ) {
        await deleteWorkout(workout.id);
        stopRest();
      }
      return;
    }
    const open = all.length - done.length;
    if (
      open > 0 &&
      !confirm(
        tr(
          `${open} set(s) zijn niet afgevinkt en worden niet opgeslagen. Afronden?`,
          `${open} set(s) are not ticked off and won't be saved. Finish?`,
        ),
      )
    )
      return;
    await finishWorkout(workout.id);
    stopRest();
    onFinished(workout.id);
  }

  async function cancel() {
    if (
      !confirm(
        tr(
          'Workout annuleren? Alles van deze training wordt verwijderd.',
          'Cancel workout? Everything from this session will be deleted.',
        ),
      )
    )
      return;
    await deleteWorkout(workout.id);
    stopRest();
  }

  return (
    <div className="screen workout">
      <header className="topbar">
        {editing ? (
          <span />
        ) : (
          <button className="icon-btn" onClick={onMinimize} aria-label={tr('Minimaliseren', 'Minimise')}>
            <Icon name="down" />
          </button>
        )}
        <div className="topbar-title">
          <input
            className="title-input"
            value={workout.name}
            onChange={(e) => db.workouts.update(workout.id, { name: e.target.value })}
          />
          <span className="small muted">
            {editing
              ? `${tr('Bewerken', 'Editing')} · ${new Date(workout.startedAt).toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short' })}`
              : fmtDuration(now - workout.startedAt)}
          </span>
        </div>
        <button className="btn primary small-btn" onClick={finish}>
          {editing ? tr('Opslaan', 'Save') : tr('Klaar', 'Finish')}
        </button>
        <div
          className="progress"
          aria-label={tr(`${doneCount} van ${totalCount} sets gedaan`, `${doneCount} of ${totalCount} sets done`)}
        >
          <div className="progress-fill" style={{ width: `${totalCount ? (doneCount / totalCount) * 100 : 0}%` }} />
        </div>
        <span className="progress-label small muted">
          {tr(`${doneCount} van ${totalCount} sets gedaan`, `${doneCount} of ${totalCount} sets done`)}
        </span>
      </header>

      <main className="content">
        {!editing && left > 5 && (
          <button className="time-bar" onClick={() => setTimeOpen(true)}>
            <span>
              {tr('Nog ', '')}± <strong className="num">{left} min</strong>
              {tr('', ' left')}
            </span>
            <span className="time-bar-action">{tr('Weinig tijd?', 'Short on time?')}</span>
          </button>
        )}
        {workout.herstel && (
          <section className="coach-banner">
            <strong>{tr('Herstelweek', 'Recovery week')}</strong>
            <p>{workout.herstel}</p>
          </section>
        )}
        {workout.exerciseIds.length === 0 && (
          <p className="empty">
            {tr('Voeg je eerste oefening toe om te beginnen.', 'Add your first exercise to get started.')}
          </p>
        )}
        {workout.exerciseIds.map((exId) => (
          <ExerciseCard
            key={exId}
            workout={workout}
            exerciseId={exId}
            editing={editing}
            sets={(sets ?? []).filter((s) => s.exerciseId === exId).sort((a, b) => a.order - b.order)}
          />
        ))}
        <button className="btn secondary block" onClick={() => setPicking(true)}>
          + {tr('Oefening toevoegen', 'Add exercise')}
        </button>
        {editing ? (
          <p className="small muted center">
            {tr(
              'Wijzigingen worden direct bewaard. Alleen afgevinkte sets tellen mee.',
              'Changes are saved right away. Only ticked-off sets count.',
            )}
          </p>
        ) : (
          <button className="btn danger-text block" onClick={cancel}>
            {tr('Workout annuleren', 'Cancel workout')}
          </button>
        )}
      </main>

      {timeOpen && <TimeSheet workout={workout} left={left} onClose={() => setTimeOpen(false)} />}
      <div className="workout-bottom">
        <RestBar />
      </div>

      {picking && (
        <ExercisePicker
          exclude={workout.exerciseIds}
          onClose={() => setPicking(false)}
          onConfirm={async (list) => {
            setPicking(false);
            await addExercisesToWorkout(workout, list);
          }}
        />
      )}
    </div>
  );
}

type Overlay = 'menu' | 'info' | 'note' | 'rest' | 'progress' | 'replace' | null;

function ExerciseCard({
  workout,
  exerciseId,
  sets,
  editing,
}: {
  workout: Workout;
  exerciseId: number;
  sets: WorkoutSet[];
  editing: boolean;
}) {
  const exercise = useLiveQuery(() => db.exercises.get(exerciseId), [exerciseId]);
  const [rpeAsked, setRpeAsked] = useState(0);
  const prev = useLiveQuery(() => previousSets(exerciseId, workout.id), [exerciseId, workout.id]) ?? [];
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [setMenu, setSetMenu] = useState<WorkoutSet | null>(null);
  const settings = useSettings();
  const rest = restFor(workout, exercise);
  const recompute = () => recomputePrs(workout.id, exerciseId);
  const superset = supersetInfo(workout.exerciseIds, workout.supersets).get(exerciseId);

  // Work sets are numbered 1, 2, 3; warm-ups show "W" and don't count.
  const labels: string[] = [];
  const workIndex: number[] = [];
  let n = 0;
  for (const s of sets) {
    if (s.warmup) {
      labels.push('W');
      workIndex.push(-1);
    } else {
      labels.push(String(++n));
      workIndex.push(n - 1);
    }
  }

  // The set you're about to do gets quick −/+ buttons.
  const nextOpen = sets.find((s) => !s.done && !s.warmup);

  async function addSet() {
    const last = sets[sets.length - 1];
    const p = prev[n];
    await db.sets.add({
      workoutId: workout.id,
      exerciseId,
      order: (last?.order ?? -1) + 1,
      weight: last && !last.warmup ? last.weight : (p?.weight ?? last?.weight ?? null),
      reps: last && !last.warmup ? last.reps : (p?.reps ?? last?.reps ?? null),
      done: false,
    } as WorkoutSet);
  }

  async function toggle(set: WorkoutSet, index: number) {
    if (set.done) {
      await db.sets.update(set.id, { done: false, doneAt: undefined });
      await recomputePrs(workout.id, exerciseId);
      return;
    }
    // Empty fields fall back to what you did last time (shown as placeholder).
    const p = workIndex[index] >= 0 ? prev[workIndex[index]] : undefined;
    const weight = set.weight ?? p?.weight ?? null;
    const reps = set.reps ?? p?.reps ?? null;
    if (reps == null) return;
    await db.sets.update(set.id, { weight, reps, done: true, doneAt: Date.now() });
    if (!set.warmup) {
      // Carry the weight down to the following work sets you haven't filled in yet.
      const later = sets.slice(index + 1).filter((s) => !s.done && !s.warmup && s.weight == null);
      await Promise.all(later.map((s) => db.sets.update(s.id, { weight })));
    }
    if (editing) {
      await recomputePrs(workout.id, exerciseId);
      return;
    }
    if (superset && !superset.last && !set.warmup) {
      // In a superset you go straight to the next exercise; rest comes after the last one.
      const nextId = workout.exerciseIds[workout.exerciseIds.indexOf(exerciseId) + 1];
      const next = await db.exercises.get(nextId);
      showToast(
        tr(
          `Superset ${superset.label}: door naar ${next?.name ?? 'de volgende oefening'}`,
          `Superset ${superset.label}: on to ${next?.name ?? 'the next exercise'}`,
        ),
      );
    } else if (settings.restAuto) {
      startRest(set.warmup ? Math.min(60, rest) : rest);
    }
    const fresh = await recomputePrs(workout.id, exerciseId);
    const mine = fresh.find((s) => s.id === set.id);
    if (mine?.pr && exercise) showPrBanner({ exercise: exercise.name, ...describePr(mine, mine.pr) });
  }

  async function addWarmups() {
    const firstOpen = sets.findIndex((s) => !s.warmup && !s.done);
    const p = firstOpen >= 0 ? prev[workIndex[firstOpen]] : undefined;
    const work = firstOpen >= 0 ? (sets[firstOpen].weight ?? p?.weight) : undefined;
    if (!work) {
      showToast(
        tr('Vul eerst het gewicht van je eerste werkset in', 'First fill in the weight of your first work set'),
      );
      return;
    }
    const planned = warmupSets(work, exercise?.equipment === 'barbell', settings.barWeight, settings.weightStep);
    if (!planned.length) {
      showToast(tr('Dit gewicht is te licht voor warming-up sets', 'This weight is too light for warm-up sets'));
      return;
    }
    await addWarmupSets(workout.id, exerciseId, planned);
    showToast(
      planned.length === 1
        ? tr('1 warming-up set toegevoegd', '1 warm-up set added')
        : tr(`${planned.length} warming-up sets toegevoegd`, `${planned.length} warm-up sets added`),
    );
  }

  async function removeExercise() {
    if (
      confirm(
        tr(
          `${exercise?.name ?? 'Oefening'} uit deze workout verwijderen?`,
          `Remove ${exercise?.name ?? 'exercise'} from this workout?`,
        ),
      )
    ) {
      await removeExerciseFromWorkout(workout, exerciseId);
    }
  }

  const isLast = workout.exerciseIds.indexOf(exerciseId) === workout.exerciseIds.length - 1;
  const linked = workout.supersets?.includes(exerciseId) ?? false;
  const hasOpen = sets.some((s) => !s.done);
  const menu: Action[] = [
    ...(!editing && hasOpen
      ? [{ label: tr('Bezet? Kies een vervanger', 'Taken? Pick a replacement'), onClick: () => setOverlay('replace') }]
      : []),
    { label: tr('Uitvoering bekijken', 'How to do it'), onClick: () => setOverlay('info') },
    ...(isLast && !linked
      ? []
      : [
          {
            label: linked
              ? tr('Superset met volgende opheffen', 'Unlink superset with next')
              : tr('Superset met volgende oefening', 'Superset with next exercise'),
            onClick: () => db.workouts.update(workout.id, { supersets: toggleLink(workout.supersets, exerciseId) }),
          },
        ]),
    { label: tr('Warming-up sets toevoegen', 'Add warm-up sets'), onClick: addWarmups },
    {
      label: exercise?.note ? tr('Notitie bewerken', 'Edit note') : tr('Notitie toevoegen', 'Add note'),
      onClick: () => setOverlay('note'),
    },
    { label: `${tr('Rusttijd', 'Rest time')}: ${fmtRest(rest)}`, onClick: () => setOverlay('rest') },
    { label: tr('Voortgang bekijken', 'View progress'), onClick: () => setOverlay('progress') },
    { label: tr('Oefening verwijderen', 'Remove exercise'), onClick: removeExercise, danger: true },
  ];

  // Coach workouts ask how heavy the set you just ticked off felt (optional, one tap).
  const lastDone = sets
    .filter((s) => s.done && !s.warmup && s.doneAt)
    .sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0))[0];
  const askRpeFor =
    workout.coach && !editing && lastDone && lastDone.rpe == null && !RPE_SKIPPED.has(lastDone.id) && rpeAsked >= 0
      ? lastDone.id
      : undefined;

  return (
    <section className={`card exercise-card ${superset ? 'superset' : ''}`}>
      {superset && (
        <span className="superset-tag">
          Superset {superset.label} · {superset.position}/{superset.size}
          {superset.last ? tr(' · daarna rust', ' · then rest') : tr(' · geen rust', ' · no rest')}
        </span>
      )}
      <div className="card-header">
        <Thumb exercise={exercise} onClick={() => setOverlay('info')} />
        <div className="grow">
          <h3>{exercise?.name ?? '…'}</h3>
          <span className="small muted">
            {tr('Rust', 'Rest')} {fmtRest(rest)}
            {!!workout.progress?.[exerciseId] && (
              <span className="progress-up">
                {' '}
                · ↑ {fmtWeight(workout.progress[exerciseId])} kg {tr('t.o.v. vorige keer', 'vs last time')}
              </span>
            )}
          </span>
        </div>
        <button
          className="icon-btn"
          onClick={() => setOverlay('menu')}
          aria-label={tr('Menu van oefening', 'Exercise menu')}
        >
          <Icon name="more" />
        </button>
      </div>
      <NoteBlock note={exercise?.note} />
      {workout.coach?.[exerciseId] && <CoachLine advies={workout.coach[exerciseId]} />}
      <div className="set-grid set-head">
        <span>Set</span>
        <span>{tr('Vorige', 'Previous')}</span>
        <span>kg</span>
        <span>Reps</span>
        <span>✓</span>
      </div>
      {sets.map((s, i) => (
        <Fragment key={s.id}>
          <SetRow
            set={s}
            label={labels[i]}
            prev={workIndex[i] >= 0 ? prev[workIndex[i]] : undefined}
            onToggle={() => toggle(s, i)}
            onMenu={() => setSetMenu(s)}
            onEdited={() => s.done && recompute()}
            quick={
              s.id === nextOpen?.id
                ? {
                    step: settings.weightStep,
                    weighted: exercise?.equipment !== 'bodyweight',
                    prev: workIndex[i] >= 0 ? prev[workIndex[i]] : undefined,
                  }
                : undefined
            }
          />
          {s.id === askRpeFor && <RpeAsk set={s} onDone={() => setRpeAsked((x) => x + 1)} />}
        </Fragment>
      ))}
      <button className="btn ghost block" onClick={addSet}>
        + Set
      </button>

      {overlay === 'menu' && <ActionSheet title={exercise?.name} actions={menu} onClose={() => setOverlay(null)} />}
      {overlay === 'info' && (
        <ExerciseInfo
          exerciseId={exerciseId}
          onClose={() => setOverlay(null)}
          primary={{ label: tr('Terug naar je workout', 'Back to your workout'), onClick: () => setOverlay(null) }}
        />
      )}
      {overlay === 'note' && exercise && <NoteSheet exercise={exercise} onClose={() => setOverlay(null)} />}
      {overlay === 'progress' && <ProgressSheet exerciseId={exerciseId} onClose={() => setOverlay(null)} />}
      {overlay === 'replace' && exercise && (
        <ReplaceSheet workout={workout} exercise={exercise} onClose={() => setOverlay(null)} />
      )}
      {overlay === 'rest' && (
        <RestSheet
          value={rest}
          onClose={() => setOverlay(null)}
          onPick={(s) => db.workouts.update(workout.id, { rest: { ...workout.rest, [exerciseId]: s } })}
        />
      )}
      {setMenu && (
        <ActionSheet
          title={`Set ${labels[sets.findIndex((s) => s.id === setMenu.id)] ?? ''}`}
          onClose={() => setSetMenu(null)}
          actions={setActions(setMenu, exercise, recompute)}
        />
      )}
    </section>
  );
}

function setActions(set: WorkoutSet, exercise: Exercise | undefined, recompute: () => Promise<unknown>): Action[] {
  return [
    { label: tr('Set dupliceren', 'Duplicate set'), onClick: () => duplicateSet(set) },
    {
      label: set.warmup
        ? tr('Markeren als werkset', 'Mark as work set')
        : tr('Markeren als warming-up', 'Mark as warm-up'),
      onClick: async () => {
        await db.sets.update(set.id, { warmup: !set.warmup, pr: undefined });
        await recompute();
      },
    },
    {
      label: tr('Set verwijderen', 'Delete set'),
      danger: true,
      onClick: async () => {
        const restore = await deleteSet(set);
        await recompute();
        showToast(`${tr('Set verwijderd', 'Set deleted')}${exercise ? ` (${exercise.name})` : ''}`, async () => {
          await restore();
          await recompute();
        });
      },
    },
  ];
}

function SetRow({
  set,
  label,
  prev,
  onToggle,
  onMenu,
  onEdited,
  quick,
}: {
  set: WorkoutSet;
  label: string;
  prev?: WorkoutSet;
  onToggle: () => void;
  onMenu: () => void;
  onEdited: () => void;
  quick?: { step: number; weighted: boolean; bar?: number; prev?: WorkoutSet };
}) {
  const [weight, setWeight] = useNumberField(set.weight);
  const [reps, setReps] = useNumberField(set.reps);

  function fillFromPrev() {
    if (prev) db.sets.update(set.id, { weight: prev.weight, reps: prev.reps }).then(onEdited);
  }

  return (
    <div className={`set-grid set-row ${set.done ? 'done' : ''} ${set.warmup ? 'warmup' : ''} ${set.pr ? 'pr' : ''}`}>
      <button className="set-num" onClick={onMenu} aria-label={`Set ${label}, menu`}>
        {set.pr ? '🏆' : label}
      </button>
      <button className="prev" onClick={fillFromPrev} disabled={!prev}>
        {prev ? fmtSet(prev) : '–'}
      </button>
      <input
        inputMode="decimal"
        value={weight}
        placeholder={prev ? fmtWeight(prev.weight) : '0'}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          setWeight(e.target.value);
          db.sets.update(set.id, { weight: parseNum(e.target.value) }).then(onEdited);
        }}
      />
      <input
        inputMode="numeric"
        value={reps}
        placeholder={prev?.reps != null ? String(prev.reps) : '0'}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          setReps(e.target.value);
          const n = parseNum(e.target.value);
          db.sets.update(set.id, { reps: n == null ? null : Math.round(n) }).then(onEdited);
        }}
      />
      <button
        className={`check ${set.done ? 'on' : ''}`}
        onClick={onToggle}
        aria-label={tr('Set afvinken', 'Tick off set')}
      >
        ✓
      </button>
      {(set.failure || set.rir != null || set.rpe != null) && (
        <span className="effort">
          {set.failure && <span className="effort-tag fail">{tr('Tot falen', 'To failure')}</span>}
          {set.rir != null && <span className="effort-tag">RIR {fmtWeight(set.rir)}</span>}
          {set.rpe != null && <span className="effort-tag">RPE {fmtWeight(set.rpe)}</span>}
        </span>
      )}
      {quick && <QuickAdjust set={set} {...quick} />}
    </div>
  );
}

/** Big −/+ buttons for the next set, so you don't need the keyboard. */
function QuickAdjust({
  set,
  step,
  weighted,
  prev,
}: {
  set: WorkoutSet;
  step: number;
  weighted: boolean;
  prev?: WorkoutSet;
}) {
  const weight = set.weight ?? prev?.weight ?? 0;
  const reps = set.reps ?? prev?.reps ?? 0;
  const change = (patch: Partial<WorkoutSet>) => db.sets.update(set.id, patch);
  return (
    <div className="quick-adjust">
      {weighted && (
        <div className="quick-group">
          <button
            onClick={() => change({ weight: Math.max(0, round2(weight - step)) })}
            aria-label={tr(`${fmtWeight(step)} kg minder`, `${fmtWeight(step)} kg less`)}
          >
            −
          </button>
          <span className="num">{fmtWeight(weight)} kg</span>
          <button
            onClick={() => change({ weight: round2(weight + step) })}
            aria-label={tr(`${fmtWeight(step)} kg meer`, `${fmtWeight(step)} kg more`)}
          >
            +
          </button>
        </div>
      )}
      <div className="quick-group">
        <button onClick={() => change({ reps: Math.max(0, reps - 1) })} aria-label={tr('1 rep minder', '1 rep less')}>
          −
        </button>
        <span className="num">{reps} reps</span>
        <button onClick={() => change({ reps: reps + 1 })} aria-label={tr('1 rep meer', '1 rep more')}>
          +
        </button>
      </div>
    </div>
  );
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Text state for a numeric input that follows outside changes (e.g. "copy previous"). */
function useNumberField(value: number | null): [string, (v: string) => void] {
  const [text, setText] = useState(value == null ? '' : fmtWeight(value));
  useEffect(() => {
    setText((t) => (parseNum(t) === value ? t : value == null ? '' : fmtWeight(value)));
  }, [value]);
  return [text, setText];
}

const COACH_ICON: Record<string, string> = {
  start: '👋',
  zwaarder: '⬆️',
  'meer reps': '➕',
  herhalen: '↔️',
  deload: '⬇️',
  wissel: '🔄',
  variant: '🚀',
  herstel: '🌙',
};

/** The coach's advice for this exercise: why these weights and reps are filled in. */
function CoachLine({ advies }: { advies: CoachAdvies }) {
  return (
    <p className="coach-line">
      <span aria-hidden="true">{COACH_ICON[advies.soort] ?? '💡'}</span>
      <span>{advies.reden}</span>
    </p>
  );
}

// Sets for which you tapped "Overslaan" on the RPE question (kept while the app is open).
const RPE_SKIPPED = new Set<number>();

/** One-tap RPE after ticking a set: how many reps did you have left? */
function RpeAsk({ set, onDone }: { set: WorkoutSet; onDone: () => void }) {
  const pick = async (rpe: number) => {
    await db.sets.update(set.id, { rpe });
    onDone();
  };
  return (
    <div className="rpe-ask">
      <span className="small">
        {tr('Hoe zwaar?', 'How hard?')} <span className="muted">{tr('10 = niets meer over', '10 = nothing left')}</span>
      </span>
      <div className="rpe-chips">
        {[6, 7, 8, 9, 10].map((r) => (
          <button key={r} className="chip" onClick={() => pick(r)} aria-label={`RPE ${r}`}>
            {r}
          </button>
        ))}
        <button
          className="link small"
          onClick={() => {
            RPE_SKIPPED.add(set.id);
            onDone();
          }}
        >
          {tr('Overslaan', 'Skip')}
        </button>
      </div>
    </div>
  );
}
