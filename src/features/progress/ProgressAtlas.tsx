import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { ChartColumn, Grid2X2 } from "lucide-react";
import GlassTabs from "../../components/GlassTabs";
import { pillarThemes } from "../../app/theme";
import useExperience from "../../experience/useExperience";
import { toDateKey } from "../activities/services/activityLifecycle";
import { XP_PILLARS } from "../xp/XPService";
import { HABIT_CHECK_IN_XP } from "../xp/habitXP";
import HabitCheckIn from "./HabitCheckIn";
import HabitIcon from "./HabitIcon";
import HabitEditor from "./HabitEditor";
import HabitHeatmap from "./HabitHeatmap";
import ProgressAnalytics from "./ProgressAnalytics";
import MonthlyHabitReview from "./MonthlyHabitReview";
import { habitTotals, rangeEnding } from "./habitAnalytics";
import { canLogHabit, deleteAtlasHabit, milestones, pillarForHabitCategory, readHabitCategoryPillars, readHabitViews,
  setHabitArchived, setHabitCategoryPillar, setHabitCheckIn, streakFor,
  type CheckIn, type HabitView } from "./habitAtlas";
import { offset, sunday } from "./habitService";
import "./habit-atlas.css";

const displayDate = (day: string) => new Date(day + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
const ungrouped = "Ungrouped";

export default function ProgressAtlas() {
  const today = toDateKey(useExperience().now);
  const views = useLiveQuery(readHabitViews);
  const categoryPillars = useLiveQuery(readHabitCategoryPillars);
  const [tab, setTab] = useState<"habits" | "analytics">("habits");
  const [weeks, setWeeks] = useState(12);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("name");
  const [archived, setArchived] = useState(false);
  const [editing, setEditing] = useState<number | "new">();
  const [selected, setSelected] = useState<{ id: number; day: string }>();
  const [confirmDelete, setConfirmDelete] = useState<number>();
  const [status, setStatus] = useState("");
  const [reward, setReward] = useState("");
  const [busy, setBusy] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const first = offset(sunday(today), -7 * (weeks - 1));
  const categories = [...new Set((views ?? []).flatMap(({ habit }) => habit.category ? [habit.category] : []))].sort();
  const filtered = useMemo(() => (views ?? []).filter(({ habit }) => (tab === "analytics" || !!habit.archivedOn === archived) &&
    (!category || (category === "ungrouped" ? !habit.category : habit.category === category.slice(6))) &&
    (!search.trim() || habit.title.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))), [views, tab, archived, category, search]);
  const ranked = useMemo(() => {
    const recent = rangeEnding(today, 28);
    return filtered.map(view => ({ view, streak: streakFor(view, today), recent: habitTotals([view], recent, today) }))
      .sort((a, b) => (sort === "streak" ? b.streak.current - a.streak.current : sort === "rate" ? (b.recent.rate ?? -1) - (a.recent.rate ?? -1) : 0)
        || a.view.habit.title.localeCompare(b.view.habit.title));
  }, [filtered, today, sort]);
  const groups = new Map<string, typeof ranked>();
  for (const item of ranked) {
    const group = item.view.habit.category ?? "";
    const rows = groups.get(group) ?? [];
    rows.push(item);
    groups.set(group, rows);
  }
  const editView = (views ?? []).find(view => view.habit.id === editing);
  const detailView = (views ?? []).find(view => view.habit.id === selected?.id);

  async function run(action: () => Promise<void>) {
    setBusy(true); setStatus(""); setReward("");
    try { await action(); }
    catch (error) { setStatus(error instanceof Error ? error.message : "Unable to save the change."); }
    finally { setBusy(false); }
  }

  function showHeatmaps(day?: string) {
    setTab("habits");
    setArchived(false);
    const view = filtered.find(item => !item.habit.archivedOn && (!day || canLogHabit(item, day))) ?? filtered.find(item => !item.habit.archivedOn);
    if (day && view?.habit.id) setSelected({ id: view.habit.id, day });
    top.current?.scrollIntoView({ block: "start" });
  }

  function checkIn(view: HabitView, day: string, entry: CheckIn | null) {
    void run(async () => {
      const earned = await setHabitCheckIn(view.habit.id!, day, entry);
      if (earned.length) setReward("Badge unlocked · " + earned.join(" · "));
      else setStatus(entry ? "Check-in saved." : "Check-in removed.");
    });
  }

  return <div className="habit-atlas" ref={top}>
    <header className="atlas-heading">
      <div><small className="atlas-kicker">Momentum / Check-in log</small><h1 className="font-pixel app-page-title">Progress</h1></div>
      <div className="habit-controls">
        <Link className="glass-button" to="/progress/activity">Activity history ↗</Link>
        <button type="button" className="glass-button glass-button-primary" onClick={() => { setTab("habits"); setArchived(false); setEditing("new"); }}>+ New habit</button>
      </div>
    </header>
    <GlassTabs className="atlas-tabs" label="Progress views" value={tab} tabs={[
      { id: "habits", label: "Habits", mark: <Grid2X2 /> },
      { id: "analytics", label: "Analytics", mark: <ChartColumn /> },
    ]} onChange={next => { setTab(next); if (next === "analytics") setEditing(undefined); setStatus(""); setReward(""); }} />
    <div className="atlas-toolbar habit-controls">
      <label>Find a habit<input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search habits" /></label>
      <label>Category<select value={category} onChange={e => setCategory(e.target.value)}><option value="">All categories</option>
        <option value="ungrouped">{ungrouped}</option>{categories.map(name => <option key={name} value={"group:" + name}>{name}</option>)}</select></label>
      {tab === "habits" && <><label>Range<select value={weeks} onChange={e => setWeeks(Number(e.target.value))}><option value={12}>12 weeks</option><option value={53}>Year</option></select></label>
      <label>Sort within groups<select value={sort} onChange={e => setSort(e.target.value)}>
        <option value="name">Name</option><option value="streak">Current streak</option><option value="rate">28-day consistency</option>
      </select></label><button type="button" className="glass-button glass-button-compact" aria-pressed={archived} onClick={() => { setArchived(!archived); setSelected(undefined); setConfirmDelete(undefined); }}>Archived</button></>}
    </div>
    {editing !== undefined && <HabitEditor key={editing} view={editView} today={today} categories={categories} onClose={() => setEditing(undefined)} />}
    <div role="status">{reward ? <p className="habit-reward-toast">{reward}</p> : status && <p>{status}</p>}</div>
    {!views ? <p>Loading your habit history…</p> : tab === "analytics" ? <>
      <MonthlyHabitReview views={filtered} today={today} />
      <div className="habit-pattern-header"><h2 className="app-section-title">Longer-term patterns</h2>
        <label>Range<select value={weeks} onChange={e => setWeeks(Number(e.target.value))}><option value={12}>12 weeks</option><option value={53}>Year</option></select></label>
      </div>
      <ProgressAnalytics views={filtered} today={today} weeks={weeks} onInspect={showHeatmaps} />
    </> : <>
      <div className="atlas-legend"><span><i data-state="done" /> Done</span><span><i data-state="due" /> Scheduled, not logged</span>
        <span><i data-state="off" /> Not scheduled</span><span>Select a square or pick a past date to edit.</span></div>
      {detailView && selected && <section className="habit-surface atlas-detail" aria-label="Edit dated check-in">
        <div className="habit-identity"><HabitIcon id={detailView.habit.icon} /><div>
          <strong>{detailView.habit.title}</strong><small>{displayDate(selected.day)}</small>
        </div></div>
        <label>Date<input type="date" max={today} value={selected.day} onChange={e => {
          const day = e.target.value;
          if (day.length === 10 && day <= today) setSelected({ id: selected.id, day });
        }} /></label>
        {canLogHabit(detailView, selected.day) ? <HabitCheckIn title={detailView.habit.title} options={detailView.habit.options}
          entry={detailView.entries.get(selected.day)} busy={busy} onChange={entry => checkIn(detailView, selected.day, entry)} />
          : <span>Not scheduled on this date.</span>}
        <button type="button" className="habit-subtle" onClick={() => setSelected(undefined)}>Close detail</button>
      </section>}
      {!groups.size && <p className="habit-surface habit-empty">{archived ? "No archived habits match." : "No habits match. Create a habit or change your filters."}</p>}
      {[...groups].sort(([a], [b]) => (a || ungrouped).localeCompare(b || ungrouped)).map(([group, items]) => <section className="atlas-group" key={group}>
        <header className="atlas-group-header">
          <h2><span aria-hidden="true" />{group || ungrouped} <small>{items.length}</small></h2>
          {group && !archived && <label className="atlas-category-pillar">
            Pillar XP
            <select aria-label={`Pillar XP for ${group}`} disabled={busy || !categoryPillars}
              value={pillarForHabitCategory(categoryPillars, group) ?? ""} onChange={event => {
                const pillar = XP_PILLARS.find(item => item === event.currentTarget.value) ?? null;
                void run(async () => {
                  await setHabitCategoryPillar(group, pillar);
                  setStatus(pillar
                    ? `${group} now earns ${HABIT_CHECK_IN_XP} ${pillarThemes[pillar].label} XP per new check-in.`
                    : `${group} check-ins no longer earn XP.`);
                });
              }}>
              <option value="">No XP</option>
              {XP_PILLARS.map(pillar => <option key={pillar} value={pillar}>{pillarThemes[pillar].label}</option>)}
            </select>
          </label>}
        </header>
        <div className="atlas-card-grid" data-wide={weeks > 12}>{items.map(({ view, streak, recent }) => {
          const { habit } = view;
          const earned = milestones.filter(mark => mark.earned(streak));
          return <article className="habit-surface atlas-card" key={habit.id}>
            <header><div className="habit-identity"><HabitIcon id={habit.icon} /><h3>{habit.title}</h3></div>
              <div className="habit-controls">
                {!archived && <button type="button" className="glass-button glass-button-quiet glass-button-compact" onClick={() => { setEditing(habit.id); top.current?.scrollIntoView({ block: "start" }); }}>Edit</button>}
                <button type="button" className="glass-button glass-button-quiet glass-button-compact" title="Edit a check-in by date" onClick={() => {
                  setSelected({ id: habit.id!, day: [...view.entries.keys()].filter(day => day <= today).sort().at(-1) ?? today });
                  top.current?.scrollIntoView({ block: "start" });
                }}>Pick date</button>
              </div></header>
            <div className="atlas-card-stats">
              <span><b className="font-pixel">{streak.current}</b> Current streak</span>
              <span><b className="font-pixel">{streak.best}</b> Best streak</span>
              <span><b className="font-pixel">{recent.rate === null ? "—" : `${recent.rate}%`}</b> Last 28 days</span>
            </div>
            <HabitHeatmap view={view} first={first} weeks={weeks} today={today}
              selected={selected?.id === habit.id ? selected?.day : undefined} onSelect={day => {
                setSelected({ id: habit.id!, day });
                requestAnimationFrame(() => document.querySelector(".atlas-detail")?.scrollIntoView({ block: "nearest" }));
              }} />
            <footer><div className="habit-badges">{earned.length ? earned.map(mark => <span key={mark.id}>{mark.title}</span>) : <small>No badges yet</small>}</div>
              <div className="habit-controls">
                <button type="button" className="glass-button glass-button-quiet glass-button-compact" disabled={busy} onClick={() => void run(async () => {
                  await setHabitArchived(habit.id!, !archived); setSelected(undefined); setStatus(archived ? "Habit restored." : "Habit archived.");
                })}>{archived ? "Restore" : "Archive"}</button>
                <button type="button" className="glass-button glass-button-quiet glass-button-compact" onClick={() => setConfirmDelete(habit.id)}>Delete</button>
              </div>
            </footer>
            {confirmDelete === habit.id && <div className="atlas-delete">
              <p>Permanently delete {habit.title} and its check-ins? Archive keeps the history.</p>
              <div className="habit-controls"><button type="button" disabled={busy} onClick={() => void run(async () => {
                await deleteAtlasHabit(habit.id!); setConfirmDelete(undefined); setSelected(undefined); setStatus("Habit deleted.");
              })}>Delete permanently</button><button type="button" className="glass-button" onClick={() => setConfirmDelete(undefined)}>Cancel</button></div>
            </div>}
          </article>;
        })}</div>
      </section>)}
    </>}
  </div>;
}
