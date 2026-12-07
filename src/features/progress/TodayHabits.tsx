import { lazy, Suspense, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import type { Habit } from "../../database/db";
import { offset } from "./habitService";
import { canLogHabit, readHabitViews, setHabitCheckIn, type CheckIn } from "./habitAtlas";
import HabitCheckIn from "./HabitCheckIn";
import "./habit-atlas.css";

const HabitIcon = lazy(() => import("./HabitIcon"));

function TodayHabitRow({ habit, entry, open, toggleOpen, busy, onChange }: {
  habit: Habit; entry?: CheckIn; open: boolean; toggleOpen: () => void;
  busy: boolean; onChange: (entry: CheckIn | null) => Promise<boolean>;
}) {
  const optionsId = useId();
  const button = useRef<HTMLButtonElement>(null);
  const hasOptions = !!(habit.options?.length || entry?.option);
  return <div className="today-habit-item">
    <button ref={button} type="button" className="today-habit-row" data-done={!!entry} aria-disabled={busy || undefined}
      aria-label={habit.title} aria-pressed={hasOptions ? undefined : !!entry}
      aria-expanded={hasOptions ? open : undefined} aria-controls={hasOptions ? optionsId : undefined}
      aria-describedby={hasOptions ? optionsId + "-state" : undefined}
      onClick={() => {
        if (busy) return;
        if (hasOptions) toggleOpen();
        else void onChange(entry ? null : {});
      }}>
      <span className="today-habit-circle" aria-hidden="true">
        {habit.icon && <Suspense fallback={null}><HabitIcon id={habit.icon} size={18} /></Suspense>}
      </span>
      <strong>{habit.title}</strong>
      <span id={optionsId + "-state"} className="today-habit-state">{entry ? (entry.option ? `${entry.option} · Done` : "Done") : hasOptions ? "Choose…" : ""}</span>
    </button>
    {hasOptions && <div id={optionsId} hidden={!open} className="today-habit-choices">
      {open && <HabitCheckIn title={habit.title} options={habit.options} entry={entry} busy={busy} onChange={async next => {
        if (await onChange(next)) {
          toggleOpen();
          button.current?.focus();
        }
      }} />}
    </div>}
  </div>;
}

function Checklist({ day }: { day: string }) {
  const views = useLiveQuery(readHabitViews);
  const [busy, setBusy] = useState<number>();
  const [openId, setOpenId] = useState<number>();
  const [notice, setNotice] = useState<{ text: string; reward?: boolean }>();
  const shown = views?.filter(view => !view.habit.archivedOn && canLogHabit(view, day)) ?? [];
  const done = shown.filter(view => view.entries.has(day)).length;
  const categories = new Map<string, typeof shown>();
  for (const view of shown) {
    const category = view.habit.category || "Ungrouped";
    const members = categories.get(category) ?? [];
    members.push(view);
    categories.set(category, members);
  }
  async function change(id: number, entry: CheckIn | null) {
    setBusy(id);
    setNotice(undefined);
    try {
      const rewards = await setHabitCheckIn(id, day, entry);
      if (rewards.length) setNotice({ text: "Badge unlocked · " + rewards.join(" · "), reward: true });
      return true;
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : "Could not change check-in." });
      return false;
    } finally {
      setBusy(undefined);
    }
  }
  return <>
    {!!shown.length && <div className="today-habit-meter"><span>{done} of {shown.length} done</span>
      <div aria-hidden="true">{shown.map(({ habit }, index) => <i key={habit.id} data-filled={index < done} />)}</div>
    </div>}
    {!views ? <p>Loading habits…</p> : !shown.length && <p>{views.some(view => !view.habit.archivedOn) ? "No habits scheduled for this day." : <>No habits yet. <Link to="/progress">Create a habit ↗</Link></>}</p>}
    <div className="today-habit-groups">
      {[...categories].map(([category, members]) => <details key={category} className="today-habit-group" open>
        <summary>
          <span className="today-habit-category-label">{category}
            {members.some(view => view.entries.has(day)) &&
              <span className="today-habit-category-dot" role="img" aria-label="Has completed habits" />}
          </span>
          <span className="today-habit-category-chevron" aria-hidden="true" />
        </summary>
        <div className="today-habit-grid">
          {members.map(({ habit, entries }) => <TodayHabitRow key={habit.id} habit={habit} entry={entries.get(day)}
            open={openId === habit.id} toggleOpen={() => setOpenId(id => id === habit.id ? undefined : habit.id)}
            busy={busy !== undefined} onChange={entry => change(habit.id!, entry)} />)}
        </div>
      </details>)}
    </div>
    <div role="status">{notice && <p className={notice.reward ? "habit-reward-toast" : ""}>{notice.text}</p>}</div>
  </>;
}

export default function TodayHabits({ today }: { today: string }) {
  const [editDay, setEditDay] = useState<string>();
  const yesterday = offset(today, -1);
  const editing = editDay === yesterday;
  return <section className="today-habits habit-surface" aria-labelledby="today-habits-heading">
    <header className="today-habit-header">
      <h2 id="today-habits-heading" className="font-pixel">What have you been up to?</h2>
      <button type="button" className="habit-subtle" aria-pressed={editing}
        onClick={() => setEditDay(editing ? undefined : yesterday)}>{editing ? "Back to today" : "Forgot yesterday?"}</button>
      <Link to="/progress">Progress ↗</Link>
    </header>
    {editing && <p className="today-habit-date">Editing yesterday · {new Date(yesterday + "T12:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" })}</p>}
    <Checklist key={editing ? yesterday : today} day={editing ? yesterday : today} />
  </section>;
}
