import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { db } from '../db';
import { logBodyWeight, weightChange } from '../bodyweight';
import { fmtDate, fmtWeight, parseNum } from '../format';
import { showToast } from '../toast';
import { LineChart } from './LineChart';
import { tr } from '../i18n';

/** Log your body weight and see how it changes. */
export function BodyWeightView() {
  const entries = useLiveQuery(() => db.bodyweights.orderBy('date').toArray(), []);
  const [input, setInput] = useState('');
  const [selected, setSelected] = useState<number | null>(null);
  const kg = parseNum(input);
  const valid = kg != null && kg >= 20 && kg <= 400;

  async function save() {
    if (!valid) return;
    await logBodyWeight(kg);
    setInput('');
    (document.activeElement as HTMLElement | null)?.blur();
    showToast(tr(`${fmtWeight(kg)} kg opgeslagen`, `${fmtWeight(kg)} kg saved`));
  }

  async function remove(id: number) {
    if (confirm(tr('Deze meting verwijderen?', 'Delete this weigh-in?'))) await db.bodyweights.delete(id);
  }

  if (!entries) return null;
  const now = Date.now();
  const latest = entries[entries.length - 1];
  const change = weightChange(entries, 30, now);
  const sign = (d: number) => (d > 0 ? '+' : d < 0 ? '−' : '±');

  return (
    <>
      <section className="card">
        <form
          className="weigh-row"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <label>
            <input
              inputMode="decimal"
              enterKeyHint="done"
              placeholder={latest ? fmtWeight(latest.kg) : '75'}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              aria-label={tr('Je gewicht in kg', 'Your weight in kg')}
            />
            <small>kg</small>
          </label>
          <button className="btn primary" disabled={!valid}>
            {tr('Opslaan', 'Save')}
          </button>
        </form>
        <p className="small muted">
          {tr(
            'Weeg jezelf het liefst ’s ochtends, op dezelfde manier. Eén meting per dag telt.',
            'Weigh yourself in the morning, the same way each time. One weigh-in per day counts.',
          )}
        </p>
      </section>

      {latest && (
        <div className="stats">
          <div className="stat">
            <span className="small muted">{tr('Nu', 'Now')}</span>
            <strong>{fmtWeight(latest.kg)} kg</strong>
          </div>
          <div className="stat">
            <span className="small muted">{tr('30 dagen', '30 days')}</span>
            <strong>{change == null ? '–' : `${sign(change)}${fmtWeight(Math.abs(change))} kg`}</strong>
          </div>
          <div className="stat">
            <span className="small muted">{tr('Metingen', 'Weigh-ins')}</span>
            <strong>{entries.length}</strong>
          </div>
        </div>
      )}

      {entries.length > 1 && (
        <section className="card chart-card">
          <LineChart
            points={entries.map((e) => ({ x: e.date, y: e.kg }))}
            format={(y) => `${fmtWeight(Math.round(y * 10) / 10)} kg`}
            selected={selected}
            onSelect={setSelected}
          />
        </section>
      )}

      {entries.length === 0 ? (
        <p className="empty">
          {tr(
            'Nog geen metingen. Vul hierboven je gewicht in om je verloop te zien.',
            'No weigh-ins yet. Enter your weight above to see your trend.',
          )}
        </p>
      ) : (
        <ul className="list card">
          {[...entries].reverse().map((e) => (
            <li key={e.id} className="list-item">
              <span className="grow">{fmtDate(e.date)}</span>
              <strong>{fmtWeight(e.kg)} kg</strong>
              <button className="link muted" onClick={() => remove(e.id)} aria-label={tr('Verwijderen', 'Delete')}>
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
