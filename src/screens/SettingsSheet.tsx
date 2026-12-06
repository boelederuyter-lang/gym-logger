import { useRef } from 'react';
import { importData } from '../db';
import { shareBackup, shareCsv } from '../backup';
import { relativeDay } from '../stats';
import { showToast } from '../toast';
import { Sheet } from '../components/Sheet';
import { fmtWeight } from '../format';
import { setSettings, useSettings, type Theme } from '../settings';
import { decimal, getLangChoice, setLangChoice, tr, type LangChoice } from '../i18n';

const BAR_OPTIONS = [20, 15, 10];
const STEP_OPTIONS = [1, 1.25, 2, 2.5, 5];
const SET_OPTIONS = [2, 3, 4, 5];
const REP_OPTIONS = [5, 6, 8, 10, 12, 15];
const REST_OPTIONS = [45, 60, 90, 120, 180];

const restLabel = (sec: number) => (sec < 60 ? `${sec} sec` : `${decimal(sec / 60)} min`);

/** A row of chips where exactly one is active. `null` is the "Auto" choice. */
function ChoiceRow<T>({
  label,
  hint,
  value,
  options,
  onChange,
}: {
  label: string;
  hint?: string;
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
}) {
  return (
    <div className="field">
      <span>{label}</span>
      {hint && <p className="small muted">{hint}</p>}
      <div className="chips wrap">
        {options.map(([v, text]) => (
          <button key={String(v)} className={`chip ${value === v ? 'active' : ''}`} onClick={() => onChange(v)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

function Switch({
  label,
  hint,
  on,
  onChange,
}: {
  label: string;
  hint?: string;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="switch-row">
      <span>
        {label}
        {hint && <small className="block muted">{hint}</small>}
      </span>
      <input type="checkbox" className="switch" checked={on} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

export function SettingsSheet({ onClose }: { onClose: () => void }) {
  const settings = useSettings();
  const fileRef = useRef<HTMLInputElement>(null);

  async function doExport() {
    if (await shareBackup()) showToast(tr('Backup gemaakt', 'Backup created'));
  }

  async function doImport(file: File) {
    if (
      !confirm(
        tr('Importeren vervangt al je huidige data. Doorgaan?', 'Importing replaces all your current data. Continue?'),
      )
    )
      return;
    try {
      await importData(await file.text());
      alert(tr('Import gelukt.', 'Import successful.'));
    } catch (e) {
      alert(`${tr('Import mislukt', 'Import failed')}: ${(e as Error).message}`);
    }
  }

  return (
    <Sheet title={tr('Instellingen', 'Settings')} onClose={onClose}>
      <h2 className="section-title">{tr('Nieuwe oefeningen', 'New exercises')}</h2>
      <p className="small muted">
        {tr(
          'Hiermee begint een oefening die je zelf toevoegt aan een workout of programma. Auto kiest per oefening (zware oefeningen minder reps en meer rust). Coachschema’s houden hun eigen plan.',
          'An exercise you add yourself to a workout or program starts with these. Auto picks per exercise (heavy lifts get fewer reps and more rest). Coach plans keep their own plan.',
        )}
      </p>
      <ChoiceRow
        label={tr('Sets', 'Sets')}
        value={settings.defaultSets}
        options={[[null, tr('Auto', 'Auto')], ...SET_OPTIONS.map((n): [number, string] => [n, String(n)])]}
        onChange={(v) => setSettings({ defaultSets: v })}
      />
      <ChoiceRow
        label={tr('Reps', 'Reps')}
        hint={tr('Buikoefeningen houden hun eigen aantal.', 'Core exercises keep their own count.')}
        value={settings.defaultReps}
        options={[[null, tr('Auto', 'Auto')], ...REP_OPTIONS.map((n): [number, string] => [n, String(n)])]}
        onChange={(v) => setSettings({ defaultReps: v })}
      />
      <ChoiceRow
        label={tr('Rust tussen sets', 'Rest between sets')}
        value={settings.defaultRest}
        options={[[null, tr('Auto', 'Auto')], ...REST_OPTIONS.map((n): [number, string] => [n, restLabel(n)])]}
        onChange={(v) => setSettings({ defaultRest: v })}
      />

      <h2 className="section-title">{tr('Tijdens je workout', 'During your workout')}</h2>
      <Switch
        label={tr('Rusttimer automatisch starten', 'Start rest timer automatically')}
        hint={tr('Zodra je een set afvinkt.', 'As soon as you tick off a set.')}
        on={settings.restAuto}
        onChange={(v) => setSettings({ restAuto: v })}
      />
      <Switch
        label={tr('Piepje aan het einde van de rust', 'Beep when rest is over')}
        on={settings.restBeep}
        onChange={(v) => setSettings({ restBeep: v })}
      />
      <Switch
        label={tr('Trillen', 'Vibrate')}
        hint={tr('Bij een record en als de rust voorbij is.', 'At a record and when rest is over.')}
        on={settings.vibrate}
        onChange={(v) => setSettings({ vibrate: v })}
      />
      <Switch
        label={tr('Scherm aan houden', 'Keep screen on')}
        hint={tr('Je telefoon gaat niet op slot tijdens een workout.', 'Your phone does not lock during a workout.')}
        on={settings.keepAwake}
        onChange={(v) => setSettings({ keepAwake: v })}
      />

      <h2 className="section-title">{tr('Gewichten', 'Weights')}</h2>
      <ChoiceRow
        label={tr('Gewicht van de stang', 'Barbell weight')}
        value={settings.barWeight}
        options={BAR_OPTIONS.map((w): [number, string] => [w, `${w} kg`])}
        onChange={(v) => setSettings({ barWeight: v })}
      />
      <ChoiceRow
        label={tr('Kleinste gewichtstap', 'Smallest weight step')}
        hint={tr(
          'De stap waarmee je gewicht omhoog gaat. Warming-up sets worden hierop afgerond.',
          'The step your weight goes up by. Warm-up sets are rounded to this.',
        )}
        value={settings.weightStep}
        options={STEP_OPTIONS.map((w): [number, string] => [w, `${fmtWeight(w)} kg`])}
        onChange={(v) => setSettings({ weightStep: v })}
      />

      <h2 className="section-title">{tr('Weergave', 'Display')}</h2>
      <ChoiceRow<Theme>
        label={tr('Thema', 'Theme')}
        value={settings.theme}
        options={[
          ['auto', tr('Automatisch', 'Automatic')],
          ['light', tr('Licht', 'Light')],
          ['dark', tr('Donker', 'Dark')],
        ]}
        onChange={(v) => setSettings({ theme: v })}
      />
      <ChoiceRow<LangChoice>
        label={tr('Taal', 'Language')}
        value={getLangChoice()}
        options={[
          ['auto', tr('Automatisch', 'Automatic')],
          ['nl', 'Nederlands'],
          ['en', 'English'],
        ]}
        onChange={(v) => setLangChoice(v)}
      />

      <h2 className="section-title">Backup</h2>
      <div className="field">
        <p className="small muted">
          {tr(
            'Je data staat alleen op deze telefoon. Bewaar de backup in iCloud Drive (Delen → Bewaar in Bestanden), dan raak je niets kwijt als je de app verwijdert of een nieuwe telefoon krijgt. Laatste backup:',
            'Your data lives only on this phone. Save the backup to iCloud Drive (Share → Save to Files) so you lose nothing if you delete the app or get a new phone. Last backup:',
          )}{' '}
          {relativeDay(settings.lastBackupAt, Date.now())}.
        </p>
        <div className="row-buttons">
          <button className="btn secondary" onClick={doExport}>
            {tr('Exporteren', 'Export')}
          </button>
          <button className="btn secondary" onClick={() => fileRef.current?.click()}>
            {tr('Importeren', 'Import')}
          </button>
        </div>
        <button className="btn ghost block" onClick={() => void shareCsv()}>
          {tr('Exporteer als spreadsheet (CSV)', 'Export as spreadsheet (CSV)')}
        </button>
        <p className="small muted">
          {tr(
            'Alle sets in een tabel, voor Numbers, Excel of Google Sheets. Om terug te zetten gebruik je de backup hierboven.',
            'All sets in a table, for Numbers, Excel or Google Sheets. To restore, use the backup above.',
          )}
        </p>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) doImport(f);
            e.target.value = '';
          }}
        />
      </div>
    </Sheet>
  );
}
