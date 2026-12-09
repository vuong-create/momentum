import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { useSearchParams } from "react-router-dom";
import { ClipboardList, Dumbbell } from "lucide-react";
import GlassTabs from "../../components/GlassTabs";
import HeadingTotal from "../../components/HeadingTotal";
import { db } from "../../database/db";
import useExperience from "../../experience/useExperience";
import { toDateKey } from "../activities/services/activityLifecycle";
import { blockForDate, getBlockRoutines, restoreLogBlock, workoutCalendarEntries } from "./services/workoutLogService";
import WorkoutLogForm from "./components/WorkoutLogForm";
import { WorkoutBlockEditor } from "./components/WorkoutBlockEditor";
import { dateLabel, describeSet, offsetDate } from "./workoutLogDisplay";
import "./athletics.css";
import "./workoutLog.css";

const weekdayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const startOfWeek = (day: string) => offsetDate(day, -new Date(day + "T12:00:00Z").getUTCDay());

export default function AthleticsPage() {
  const experience = useExperience();
  const today = toDateKey(experience.now);
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState<"log" | "build">("log");
  const [workoutDate, setWorkoutDate] = useState("");
  const [routineId, setRoutineId] = useState("");
  const [week, setWeek] = useState("");
  const [entryId, setEntryId] = useState("");
  const [editId, setEditId] = useState<number | "new">();
  const [revision, setRevision] = useState(0);
  const [notice, setNotice] = useState("");
  const [removedBlock, setRemovedBlock] = useState<{ id: number; name: string }>();
  const [restoreError, setRestoreError] = useState("");
  const data = useLiveQuery(async () => {
    const [blocks, templates, workouts, sessions, activities] = await Promise.all([
      db.athleticsTrainingBlocks.toArray(), db.athleticsBlockTemplates.toArray(), db.athleticsWorkouts.toArray(),
      db.athleticsPlannedSessions.toArray(), db.plannedActivities.toArray(),
    ]);
    return { blocks: blocks.filter(block => !block.deletedAt), templates, workouts, sessions, activities };
  }, []);
  const activeDate = workoutDate || today;
  const block = blockForDate(data?.blocks ?? [], activeDate);
  const template = data?.templates.find(item => item.id === block?.templateId);
  const routines = getBlockRoutines(template);
  const routine = routines.find(item => item.id === routineId) ?? routines[0];
  const workouts = data?.workouts ?? [];
  const entries = workoutCalendarEntries(workouts, data?.sessions ?? [], data?.activities ?? []);
  const visibleWeek = week || startOfWeek(today);
  const dates = weekdayLabels.map((_, i) => offsetDate(visibleWeek, i));
  const templateFor = (id?: number) => data?.templates.find(item => item.id === id);
  const editable = data?.blocks.find(item => item.id === editId);
  const legacySession = data?.sessions.find(item => item.id === Number(params.get("session")) && !item.deletedAt);
  const selected = entries.find(item => item.key === entryId);

  function openBuilder() {
    const current = blockForDate(data?.blocks ?? [], today);
    setEditId(current?.id ?? "new");
    setView("build");
    setNotice("");
  }

  return <div className="athletics-page workout-page">
    <header className="athletics-page-header">
      <div><span className="text-label">Training log</span>
        <div className="heading-with-total"><h1 className="font-pixel app-page-title">Athletics</h1>
          <HeadingTotal count={data ? entries.length : undefined} singular="workout completed" plural="workouts completed" />
        </div>
      </div>
    </header>
    <GlassTabs className="athletics-tabs" label="Athletics sections" value={view} tabs={[
      { id: "log", label: "Log Workout", mark: <Dumbbell /> },
      { id: "build", label: "Build / Edit Block", mark: <ClipboardList /> },
    ]} onChange={next => {
      if (next === "build") openBuilder();
      else { setView("log"); setNotice(""); }
    }} />
    <div className="workout-stack">
      {notice && <p className="workout-notice" role="status">{notice}</p>}
      {removedBlock && <div className="workout-row-actions">
        <p role="status">“{removedBlock.name}” was removed. Its workout history is still available.</p>
        <button type="button" onClick={async () => {
          try {
            await restoreLogBlock(removedBlock.id);
            setEditId(removedBlock.id);
            setNotice(`“${removedBlock.name}” restored.`);
            setRemovedBlock(undefined);
            setRestoreError("");
          } catch {
            setRestoreError("Could not restore the block. Try again.");
          }
        }}>Undo block deletion</button>
        {restoreError && <p role="alert">{restoreError}</p>}
      </div>}
      {!data && <p role="status">Loading Athletics…</p>}
      {data && <>
        {view === "build" && <>
          <label className="workout-block-switcher">Block to edit<select value={editable?.id ?? "new"} onChange={event => {
            setEditId(event.target.value === "new" ? "new" : Number(event.target.value));
          }}>
            <option value="new">New block</option>
            {[...data.blocks].sort((a, b) => b.startDate.localeCompare(a.startDate)).map(item => <option key={item.id} value={item.id}>
              {item.name} · {dateLabel(item.startDate)}{item.logOnly ? "" : " (copy)"}
            </option>)}
          </select></label>
          <WorkoutBlockEditor key={editable?.id ?? "new"} block={editable} routines={getBlockRoutines(templateFor(editable?.templateId))} today={today}
            onRename={name => setNotice(`Block renamed to “${name}”.`)}
            onRemove={(id, name) => { setEditId("new"); setRemovedBlock({ id, name }); setNotice(""); setRestoreError(""); }}
            onSave={id => {
              setEditId(id);
              setWorkoutDate("");
              setView("log");
              setNotice("Block saved. Your routines appear in Log Workout during the selected dates.");
              window.scrollTo({ top: 0 });
            }} />
        </>}
        {view === "log" && <>
          {legacySession && <section className="workout-panel workout-stack" aria-label="Previous Planner session">
            <div className="workout-section-header"><div><span className="text-label">Previous Planner session</span>
              <h2>{legacySession.name}</h2><p>{dateLabel(legacySession.date)} · This record still lives in Planner.</p></div>
              <button type="button" onClick={() => setParams({})}>Close</button></div>
            {legacySession.exercises.length > 0 && <ul>{legacySession.exercises.map(exercise => <li key={exercise.id}>{exercise.name}</li>)}</ul>}
          </section>}
          <section className="workout-panel workout-stack workout-log-panel" aria-labelledby="log-workout-heading">
            <div className="workout-section-header">
              <div>
                <span className="text-label">{block ? block.name : "Training"}</span>
                <h2 className="app-section-title" id="log-workout-heading">Log Workout</h2>
                {block && <p>{dateLabel(block.startDate, { month: "short", day: "numeric" })} – {dateLabel(block.endDate)}</p>}
              </div>
              <label>Workout date<input type="date" value={activeDate} max={today} onChange={event => {
                if (event.target.value && event.target.value <= today) setWorkoutDate(event.target.value);
              }} /></label>
            </div>
            {!routine || !block?.id ? <div className="workout-empty">
              <p>No workout forms are available for this date. Build a block or choose a date inside an existing block.</p>
              <button type="button" onClick={openBuilder}>Build / Edit Block</button>
            </div> : <>
              <div className="workout-routine-list" role="group" aria-label="Choose workout">
                {routines.map(item => <button type="button" key={item.id} aria-pressed={item.id === routine.id}
                  onClick={() => { setRoutineId(item.id); setNotice(""); }}>{item.name}</button>)}
              </div>
              <WorkoutLogForm key={`${block.id}:${routine.id}:${revision}`} routine={routine} blockId={block.id} date={activeDate} workouts={workouts}
                onSaved={(id, name, day) => {
                  setRevision(current => current + 1);
                  setWeek(startOfWeek(day));
                  setEntryId(`workout-${id}`);
                  setNotice(`${name} saved for ${dateLabel(day)}.`);
                  experience.playFeedback("workout-completed");
                  requestAnimationFrame(() => document.getElementById("athletics-workout-calendar")?.scrollIntoView({ block: "start" }));
                }} />
            </>}
          </section>
          <section id="athletics-workout-calendar" className="workout-panel workout-stack" aria-labelledby="workout-calendar-heading">
            <div className="workout-section-header"><div><span className="text-label">Completed sessions</span><h2 className="app-section-title" id="workout-calendar-heading">Workout Calendar</h2>
              <p>{dateLabel(visibleWeek, { month: "short", day: "numeric" })} – {dateLabel(dates[6])}</p></div>
              <div className="workout-row-actions">
                <button type="button" aria-label="Previous workout week" onClick={() => { setWeek(offsetDate(visibleWeek, -7)); setEntryId(""); }}>←</button>
                <button type="button" onClick={() => { setWeek(""); setEntryId(""); }}>This week</button>
                <button type="button" aria-label="Next workout week" onClick={() => { setWeek(offsetDate(visibleWeek, 7)); setEntryId(""); }}>→</button>
              </div>
            </div>
            <div className="workout-week" aria-label="Sunday through Saturday">
              {dates.map((day, i) => {
                const dayEntries = entries.filter(entry => entry.date === day);
                return <div key={day} className="workout-day" role="group" aria-label={dateLabel(day, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}>
                  <div className="workout-day-label" aria-current={day === today ? "date" : undefined}><small>{weekdayLabels[i]}</small><strong>{Number(day.slice(-2))}</strong></div>
                  {dayEntries.map(entry => <button type="button" key={entry.key} aria-pressed={entry.key === entryId}
                    aria-label={`${entry.name} on ${day}`} onClick={() => setEntryId(entry.key === entryId ? "" : entry.key)}>{entry.name}</button>)}
                  {!dayEntries.length && <span className="workout-day-empty" aria-label="No workouts logged">—</span>}
                </div>;
              })}
            </div>
            {selected && <section className="workout-history-details workout-stack" aria-label="Workout details">
              <div><h3>{selected.name}</h3><p>{dateLabel(selected.date)}</p></div>
              {selected.workout ? <>
                {selected.workout.notes && <p className="workout-note-copy">{selected.workout.notes}</p>}
                {selected.workout.exercises.length ? <ul className="workout-detail-list">{selected.workout.exercises.map(move => <li key={move.id}>
                  <strong>{move.name}</strong><span>{move.sets.filter(set => set.completed).map(describeSet).join(" / ")}</span>
                  {move.notes && <p className="workout-note-copy">{move.notes}</p>}
                </li>)}</ul> : <p>No sets recorded for this session.</p>}
              </> : <p>Completed in an earlier block. No set details were recorded.</p>}
            </section>}
          </section>
        </>}
      </>}
    </div>
  </div>;
}
