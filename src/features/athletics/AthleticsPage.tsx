import { useMemo, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { useSearchParams } from "react-router-dom";
import { ClipboardList, Dumbbell } from "lucide-react";
import GlassTabs from "../../components/GlassTabs";
import HeadingTotal from "../../components/HeadingTotal";
import { db } from "../../database/db";
import useExperience from "../../experience/useExperience";
import { toDateKey } from "../activities/services/activityLifecycle";
import { blockForDate, getBlockRoutines, isWorkoutDateWithinBlock, moveWorkoutCalendarEntry, restoreLogBlock, workoutCalendarEntries, type CalendarEntry } from "./services/workoutLogService";
import WorkoutLogForm from "./components/WorkoutLogForm";
import { WorkoutBlockEditor } from "./components/WorkoutBlockEditor";
import { dateLabel, describeSet, offsetDate } from "./workoutLogDisplay";
import "./athletics.css";
import "./workoutLog.css";

const weekdayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const startOfWeek = (day: string) => offsetDate(day, -new Date(day + "T12:00:00Z").getUTCDay());
const workoutDragType = "application/x-momentum-workout";

export default function AthleticsPage() {
  const experience = useExperience();
  const today = toDateKey(experience.now);
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState<"log" | "build">("log");
  const [workoutDate, setWorkoutDate] = useState("");
  const [logBlockId, setLogBlockId] = useState<number>();
  const [routineId, setRoutineId] = useState("");
  const [week, setWeek] = useState("");
  const [entryId, setEntryId] = useState("");
  const [moveDate, setMoveDate] = useState<string>();
  const [moveFeedback, setMoveFeedback] = useState<{ message: string; error?: boolean }>();
  const [draggedKey, setDraggedKey] = useState("");
  const [dropDay, setDropDay] = useState("");
  const moving = useRef(false);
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
    return { blocks, templates, workouts, sessions, activities };
  }, []);
  const blocks = useMemo(() => (data?.blocks ?? []).filter(block => !block.deletedAt)
    .sort((a, b) => b.startDate.localeCompare(a.startDate)), [data]);
  const explicitBlock = blocks.find(item => item.id === logBlockId);
  const requestedDate = workoutDate || today;
  const activeDate = explicitBlock
    ? requestedDate < explicitBlock.startDate ? explicitBlock.startDate
      : requestedDate > explicitBlock.endDate ? explicitBlock.endDate : requestedDate
    : requestedDate;
  const block = explicitBlock ?? blockForDate(blocks, activeDate);
  const template = data?.templates.find(item => item.id === block?.templateId);
  const routines = getBlockRoutines(template);
  const routine = routines.find(item => item.id === routineId) ?? routines[0];
  const workouts = data?.workouts ?? [];
  const entries = workoutCalendarEntries(workouts, data?.sessions ?? [], data?.activities ?? []);
  const visibleWeek = week || startOfWeek(today);
  const dates = weekdayLabels.map((_, i) => offsetDate(visibleWeek, i));
  const templateFor = (id?: number) => data?.templates.find(item => item.id === id);
  const editable = blocks.find(item => item.id === editId);
  const legacySession = data?.sessions.find(item => item.id === Number(params.get("session")) && !item.deletedAt);
  const selected = entries.find(item => item.key === entryId);
  const draggedEntry = entries.find(item => item.key === draggedKey);
  const calendarBlockFor = (entry: CalendarEntry) => data?.blocks.find(item => item.id === entry.blockId);
  const selectedBlock = selected ? calendarBlockFor(selected) : undefined;

  function openBuilder() {
    const current = block ?? blockForDate(blocks, today);
    setEditId(current?.id ?? "new");
    setView("build");
    setNotice("");
  }

  function chooseEntry(key: string) {
    setEntryId(key);
    setMoveDate(undefined);
    setMoveFeedback(undefined);
  }

  async function moveEntry(entry: CalendarEntry, day: string) {
    if (day === entry.date || moving.current) return;
    moving.current = true;
    setMoveFeedback(undefined);
    try {
      await moveWorkoutCalendarEntry(entry, day);
      chooseEntry(entry.key);
      setWeek(startOfWeek(day));
      setMoveFeedback({ message: `${entry.name} moved to ${dateLabel(day)}.` });
    } catch (cause) {
      setMoveFeedback({ message: cause instanceof Error ? cause.message : "Could not move this workout.", error: true });
    } finally {
      moving.current = false;
    }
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
            {blocks.map(item => <option key={item.id} value={item.id}>
              {item.name} · {dateLabel(item.startDate)}{item.logOnly ? "" : " (copy)"}
            </option>)}
          </select></label>
          <WorkoutBlockEditor key={editable?.id ?? "new"} block={editable} routines={getBlockRoutines(templateFor(editable?.templateId))} today={today}
            onRename={name => setNotice(`Block renamed to “${name}”.`)}
            onRemove={(id, name) => { setEditId("new"); setRemovedBlock({ id, name }); setNotice(""); setRestoreError(""); }}
            onSave={id => {
              setEditId(id);
              setLogBlockId(id);
              setWorkoutDate("");
              setView("log");
              setNotice("Block saved. Your routines appear in Log Workout during the selected dates.");
              window.scrollTo({ top: 0 });
            }} />
        </>}
        {view === "log" && <>
          {legacySession && <section className="workout-panel workout-stack" aria-label="Previous Planner session">
            <div className="workout-section-header"><div><span className="text-label">Previous Planner session</span>
              <h2>{legacySession.name}</h2><p>{dateLabel(legacySession.workoutDateOverride ?? legacySession.date)} · From an earlier training block.</p></div>
              <button type="button" onClick={() => setParams({})}>Close</button></div>
            {legacySession.exercises.length > 0 && <ul>{legacySession.exercises.map(exercise => <li key={exercise.id}>{exercise.name}</li>)}</ul>}
          </section>}
          <section className="workout-panel workout-stack workout-log-panel" aria-labelledby="log-workout-heading">
            <div className="workout-section-header workout-log-header">
              <div className="workout-log-title">
                <span className="text-label">{block ? block.name : "Training"}</span>
                <h2 className="app-section-title" id="log-workout-heading">Log Workout</h2>
                {block && <p>{dateLabel(block.startDate, { month: "short", day: "numeric" })} – {dateLabel(block.endDate)}</p>}
              </div>
              <div className="workout-log-controls">
                <label><span>Training block</span><select value={explicitBlock?.id ?? ""} onChange={event => {
                  setLogBlockId(event.currentTarget.value ? Number(event.currentTarget.value) : undefined);
                  setRoutineId("");
                  setNotice("");
                }}>
                  <option value="">{block && !explicitBlock ? `Auto · ${block.name}` : "Match date automatically"}</option>
                  {blocks.map(item => <option key={item.id} value={item.id}>{item.name} · {item.startDate}</option>)}
                </select></label>
                <label><span>Workout date</span><input type="date" value={activeDate} min={explicitBlock?.startDate}
                  max={explicitBlock && explicitBlock.endDate < today ? explicitBlock.endDate : today} disabled={activeDate > today}
                  onChange={event => {
                    if (isWorkoutDateWithinBlock(event.currentTarget.value, explicitBlock, today)) setWorkoutDate(event.currentTarget.value);
                  }} /></label>
              </div>
            </div>
            {block && activeDate > today ? <p>This block starts on {dateLabel(block.startDate)}. You can log workouts once it starts.</p> :
            !routine || !block?.id ? <div className="workout-empty">
              <p>No workout forms are available for this date. Build a block or choose a date inside an existing block.</p>
              <button type="button" onClick={openBuilder}>Build / Edit Block</button>
            </div> : <>
              <div className="workout-routine-list" role="group" aria-label="Choose workout">
                {routines.map(item => <button type="button" key={item.id} aria-pressed={item.id === routine.id}
                  onClick={() => { setRoutineId(item.id); setNotice(""); }}>{item.name}</button>)}
              </div>
              <WorkoutLogForm key={`${block.id}:${routine.id}:${revision}`} routine={routine} blockId={block.id} date={activeDate} workouts={workouts}
                onSaved={(id, name, day, xpAwarded, liftCheckedIn) => {
                  setRevision(current => current + 1);
                  setWeek(startOfWeek(day));
                  chooseEntry(`workout-${id}`);
                  setNotice(`${name} saved for ${dateLabel(day)}.${liftCheckedIn ? " Lift checked off." : ""}${xpAwarded ? ` +${xpAwarded} Athletics XP` : ""}`);
                  experience.playFeedback("workout-completed");
                  requestAnimationFrame(() => document.getElementById("athletics-workout-calendar")?.scrollIntoView({ block: "start" }));
                }} />
            </>}
          </section>
          <section id="athletics-workout-calendar" className="workout-panel workout-stack" aria-labelledby="workout-calendar-heading">
            <div className="workout-section-header"><div><span className="text-label">Completed sessions</span><h2 className="app-section-title" id="workout-calendar-heading">Workout Calendar</h2>
              <p>{dateLabel(visibleWeek, { month: "short", day: "numeric" })} – {dateLabel(dates[6])}</p></div>
              <div className="workout-row-actions">
                <button type="button" aria-label="Previous workout week" onClick={() => { setWeek(offsetDate(visibleWeek, -7)); chooseEntry(""); }}>←</button>
                <button type="button" onClick={() => { setWeek(""); chooseEntry(""); }}>This week</button>
                <button type="button" aria-label="Next workout week" onClick={() => { setWeek(offsetDate(visibleWeek, 7)); chooseEntry(""); }}>→</button>
              </div>
            </div>
            <div className="workout-week" aria-label="Sunday through Saturday">
              {dates.map((day, i) => {
                const dayEntries = entries.filter(entry => entry.date === day);
                const canDrop = draggedEntry && draggedEntry.date !== day && isWorkoutDateWithinBlock(day, calendarBlockFor(draggedEntry), today);
                return <div key={day} className="workout-day" data-drop-target={canDrop && dropDay === day ? "true" : undefined}
                  role="group" aria-label={dateLabel(day, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
                  onDragOver={event => {
                    if (!canDrop || !event.dataTransfer.types.includes(workoutDragType)) return;
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "move";
                    setDropDay(day);
                  }}
                  onDragLeave={event => {
                    if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDropDay("");
                  }}
                  onDrop={event => {
                    if (!canDrop || event.dataTransfer.getData(workoutDragType) !== draggedEntry.key) return;
                    event.preventDefault();
                    setDraggedKey("");
                    setDropDay("");
                    void moveEntry(draggedEntry, day);
                  }}>
                  <div className="workout-day-label" aria-current={day === today ? "date" : undefined}><small>{weekdayLabels[i]}</small><strong>{Number(day.slice(-2))}</strong></div>
                  {dayEntries.map(entry => <button type="button" key={entry.key} aria-pressed={entry.key === entryId} draggable
                    onDragStart={event => {
                      event.dataTransfer.setData(workoutDragType, entry.key);
                      event.dataTransfer.effectAllowed = "move";
                      setDraggedKey(entry.key);
                    }}
                    onDragEnd={() => { setDraggedKey(""); setDropDay(""); }}
                    aria-label={`${entry.name} on ${day}`} onClick={() => chooseEntry(entry.key === entryId ? "" : entry.key)}>{entry.name}</button>)}
                  {!dayEntries.length && <span className="workout-day-empty" aria-label="No workouts logged">—</span>}
                </div>;
              })}
            </div>
            {dates.some(day => entries.some(entry => entry.date === day)) &&
              <p className="workout-calendar-hint">Drag a workout to another day, or open it to change its date.</p>}
            {moveFeedback && <p role={moveFeedback.error ? "alert" : "status"}>{moveFeedback.message}</p>}
            {selected && <section className="workout-history-details workout-stack" aria-label="Workout details">
              <div className="workout-section-header">
                <div><h3>{selected.name}</h3><p>{dateLabel(selected.date)}</p></div>
                <button type="button" className="glass-button glass-button-compact" aria-expanded={moveDate !== undefined}
                  onClick={() => setMoveDate(moveDate === undefined ? selected.date : undefined)}>Change date</button>
              </div>
              {moveDate !== undefined && <form className="workout-row-actions" onSubmit={event => { event.preventDefault(); void moveEntry(selected, moveDate); }}>
                <label>Actual workout date<input type="date" value={moveDate} required min={selectedBlock?.startDate}
                  max={selectedBlock && selectedBlock.endDate < today ? selectedBlock.endDate : today}
                  onChange={event => setMoveDate(event.currentTarget.value)} /></label>
                <button type="submit" className="glass-button glass-button-compact glass-button-primary"
                  disabled={moveDate === selected.date || !isWorkoutDateWithinBlock(moveDate, selectedBlock, today)}>Save date</button>
              </form>}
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
