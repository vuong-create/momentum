import { lazy, Suspense, useId, useRef, useState } from "react";
import { allWeekdays, saveAtlasHabit, weekdayNames, type HabitView } from "./habitAtlas";
import { findHabitIcon } from "./habitIconCatalog";
import { rememberHabitIcon } from "./habitIconRecents";
import HabitIcon from "./HabitIcon";

const HabitIconPicker = lazy(() => import("./HabitIconPicker"));

export default function HabitEditor({ view, today, categories, onClose }: {
  view?: HabitView; today: string; categories: string[]; onClose: () => void;
}) {
  const habit = view?.habit;
  const period = habit?.periods.at(-1);
  const legacyRule = period?.ruleId === undefined ? undefined : view?.rules.get(period.ruleId);
  const legacyNeedsSchedule = !!habit && !period?.weekdays && (!legacyRule || legacyRule.frequency === "monthly" || legacyRule.interval > 1);
  const [title, setTitle] = useState(habit?.title ?? "");
  const [category, setCategory] = useState(habit?.category ?? "");
  const [icon, setIcon] = useState<string | null>(habit?.icon ?? null);
  const [choosingIcon, setChoosingIcon] = useState(false);
  const [options, setOptions] = useState(habit?.options?.join("\n") ?? "");
  const [weekdays, setWeekdays] = useState(period?.weekdays ?? (legacyRule?.frequency === "weekly" ? legacyRule.weekdays ?? [] : allWeekdays));
  const [start, setStart] = useState(today);
  const [keepSchedule, setKeepSchedule] = useState(legacyNeedsSchedule);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const groupId = useId();
  const iconOpener = useRef<HTMLButtonElement>(null);
  function closePicker() {
    setChoosingIcon(false);
    requestAnimationFrame(() => iconOpener.current?.focus());
  }
  return <form className="habit-surface atlas-editor" onSubmit={async event => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      await saveAtlasHabit({ title, category, icon, options: options.split("\n"), weekdays, start, keepSchedule }, habit?.id);
      if (findHabitIcon(icon) && icon) rememberHabitIcon(icon);
      onClose();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to save habit."); }
    finally { setBusy(false); }
  }}>
    <h2>{habit ? "Edit habit" : "New habit"}</h2>
    <div className="atlas-editor-fields">
      <label>Habit name<input autoFocus required maxLength={80} value={title} onChange={e => setTitle(e.target.value)} placeholder="Read" /></label>
      <label>Category <small>Optional</small><input list={groupId} maxLength={40} value={category} onChange={e => setCategory(e.target.value)} placeholder="Learning" />
        <datalist id={groupId}>{categories.map(name => <option key={name}>{name}</option>)}</datalist>
      </label>
      {!habit && <label>Start date<input type="date" required value={start} onChange={e => setStart(e.target.value)} /></label>}
      <label>Check-in options <small>Optional, one per line</small>
        <textarea rows={3} value={options} onChange={e => setOptions(e.target.value)} placeholder={"10 pages\n20 pages\n30 pages"} />
      </label>
    </div>
    <fieldset><legend>Habit icon</legend>
      <button ref={iconOpener} type="button" className="habit-icon-editor-button" aria-haspopup="dialog" onClick={() => setChoosingIcon(true)}>
        <span className="today-habit-circle" aria-hidden="true"><HabitIcon id={icon} size={19} /></span>
        <span><strong>{icon ? "Change icon" : "Choose icon"}</strong><small>{findHabitIcon(icon)?.label ?? "Optional"}</small></span>
      </button>
      {choosingIcon && <Suspense fallback={<small role="status">Loading icons…</small>}>
        <HabitIconPicker value={icon} title={title} category={category} onClose={closePicker}
          onChoose={selection => { setIcon(selection); closePicker(); }} />
      </Suspense>}
    </fieldset>
    <fieldset><legend>Scheduled days</legend>
      {legacyNeedsSchedule && <label className="habit-keep-schedule"><input type="checkbox" checked={keepSchedule} onChange={e => setKeepSchedule(e.target.checked)} /> Keep existing timing</label>}
      {!keepSchedule && <div className="habit-controls">
        <button type="button" aria-pressed={weekdays.length === 7} onClick={() => setWeekdays(allWeekdays)}>Daily</button>
        {weekdayNames.map((name, day) => <button type="button" key={name} aria-pressed={weekdays.includes(day)}
          onClick={() => setWeekdays(weekdays.includes(day) ? weekdays.filter(value => value !== day) : [...weekdays, day])}>{name}</button>)}
      </div>}
      {habit && <small>Schedule changes apply going forward. Past check-ins stay as they are.</small>}
    </fieldset>
    <div className="habit-controls"><button type="submit" className="glass-button glass-button-primary" disabled={busy}>Save habit</button><button type="button" className="glass-button" onClick={onClose}>Cancel</button></div>
    {error && <p role="alert">{error}</p>}
  </form>;
}
