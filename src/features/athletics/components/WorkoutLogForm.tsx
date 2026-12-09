import { useRef, useState, type FormEvent } from "react";
import type { AthleticsBlockTemplateActivity, AthleticsPlannedExercise, AthleticsSet, AthleticsWorkout } from "../../../database/db";
import { blankSet, exerciseHistory, modeForExercise, saveWorkoutLog, type ExerciseDraft, type SetDraft } from "../services/workoutLogService";
import { dateLabel, describeSet } from "../workoutLogDisplay";

function reuseSet(previous: AthleticsSet, move: AthleticsPlannedExercise, base = blankSet()): SetDraft {
  const mode = modeForExercise(move);
  return { ...base, side: move.perSide ? previous.side ?? "" : "",
    weight: mode === "load-reps" && previous.reps > 0 ? String(previous.weight) : "",
    reps: mode === "load-reps" && previous.reps ? String(previous.reps) : "",
    seconds: mode === "timed" && previous.durationSeconds ? String(previous.durationSeconds) : "",
    done: mode === "check-off",
  };
}

export default function WorkoutLogForm({ routine, date, blockId, workouts, onSaved }: {
  routine: AthleticsBlockTemplateActivity; date: string; blockId: number; workouts: AthleticsWorkout[];
  onSaved: (id: number, name: string, date: string, xpAwarded: number, liftCheckedIn: boolean) => void;
}) {
  const [draftId] = useState(() => crypto.randomUUID());
  const [draft, setDraft] = useState<Record<string, ExerciseDraft>>({});
  const [notes, setNotes] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const moves = routine.exercises.map(move => {
    const recent = exerciseHistory(workouts, move, date);
    // Note-only and completion-only logs shouldn't erase a usable strength baseline.
    const previous = modeForExercise(move) === "load-reps" ? recent.flatMap(item => item.sets)
      .find(set => Number.isSafeInteger(set.reps) && set.reps > 0 && Number.isFinite(set.weight) && set.weight >= 0) : undefined;
    const base = blankSet(`${draftId}:${move.id}`);
    return { move, recent, initial: { sets: [previous ? reuseSet(previous, move, base) : base], notes: "" } };
  });
  const initialDraft = Object.fromEntries(moves.map(({ move, initial }) => [move.id, initial]));

  function update(move: AthleticsPlannedExercise, change: (current: ExerciseDraft) => ExerciseDraft) {
    setDraft(current => ({ ...current, [move.id]: change(current[move.id] ?? initialDraft[move.id]) }));
  }
  function patchSet(move: AthleticsPlannedExercise, id: string, patch: Partial<SetDraft>) {
    update(move, current => ({ ...current, sets: current.sets.map(set => set.id === id ? { ...set, ...patch } : set) }));
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    setSaving(true);
    setError("");
    try {
      const { id, xpAwarded, liftCheckedIn } = await saveWorkoutLog({ blockId, routineId: routine.id, date, exercises: { ...initialDraft, ...draft }, notes });
      onSaved(id, routine.name, date, xpAwarded, liftCheckedIn);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save the workout.");
    } finally { pending.current = false; setSaving(false); }
  }

  return <form className="workout-stack workout-log-form" aria-label={`Log ${routine.name}`} noValidate onSubmit={event => void submit(event)}>
    <div className="workout-exercise-list">{moves.map(({ move, recent, initial }) => {
      const last = recent[0];
      const rows = (draft[move.id] ?? initial).sets;
      const mode = modeForExercise(move);
      const isOpen = expanded.has(move.id);
      const renderSet = (set: SetDraft, position: number) => <div className="workout-set-row" key={set.id}>
          {mode === "load-reps" && <><label><span className="workout-field-label">Weight</span><input type="number" min="0" step="any" inputMode="decimal" placeholder="Weight"
            aria-label={`${move.name} set ${position + 1} weight`} value={set.weight} onChange={event => patchSet(move, set.id, { weight: event.target.value })} /></label>
            <label><span className="workout-field-label">Reps</span><input type="number" min="1" step="1" inputMode="numeric" placeholder="Reps" aria-label={`${move.name} set ${position + 1} reps`}
              value={set.reps} onChange={event => patchSet(move, set.id, { reps: event.target.value })} /></label></>}
          {mode === "timed" && <label><span className="workout-field-label">Seconds</span><input type="number" min="1" step="1" inputMode="numeric" placeholder="Sec"
            aria-label={`${move.name} set ${position + 1} seconds`} value={set.seconds} onChange={event => patchSet(move, set.id, { seconds: event.target.value })} /></label>}
          {move.perSide && mode !== "check-off" && (position !== 0 || isOpen) && <label><span className="workout-field-label">Side</span><select aria-label={`${move.name} set ${position + 1} side`} value={set.side}
            onChange={event => patchSet(move, set.id, { side: event.target.value as SetDraft["side"] })}>
            <option value="">Side</option><option value="left">Left</option><option value="right">Right</option>
          </select></label>}
          {mode === "check-off" && <label className="workout-check"><input type="checkbox" checked={set.done} aria-label={`Mark ${move.name} done`}
            onChange={event => patchSet(move, set.id, { done: event.target.checked })} /> Done</label>}
          {position > 0 && <button type="button" aria-label={`Remove ${move.name} set ${position + 1}`}
            onClick={() => update(move, current => ({ ...current, sets: current.sets.filter(row => row.id !== set.id) }))}>Remove</button>}
        </div>;
      return <section className="workout-exercise" key={move.id} aria-label={move.name}>
        <div className="workout-exercise-main">
          <div className="workout-exercise-title">
            <h3>{move.name}</h3>
            {last?.sets.length > 0 && <p>Last: {describeSet(last.sets[0])}{last.sets.length > 1 && ` +${last.sets.length - 1}`}</p>}
          </div>
          {rows[0] && renderSet(rows[0], 0)}
          <button className="workout-more" type="button" aria-label={`Details for ${move.name}`} aria-expanded={isOpen}
            onClick={() => setExpanded(current => {
              const next = new Set(current);
              if (next.has(move.id)) next.delete(move.id); else next.add(move.id);
              return next;
            })}>
            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </div>
        <div className="workout-exercise-details" hidden={!isOpen}>
        {rows.slice(1).map((set, i) => renderSet(set, i + 1))}
        {last && <p><strong>Last · {dateLabel(last.log.date, { month: "short", day: "numeric" })}</strong>{last.exercise.notes && <span className="workout-note-copy">{last.exercise.notes}</span>}</p>}
        {last?.sets.length > 0 && mode !== "check-off" && <div className="workout-row-actions">
          {last.sets.map(set => <button type="button" key={set.id} aria-label={`Copy ${move.name} ${describeSet(set)}`}
            onClick={() => update(move, current => {
              const sets = [...current.sets];
              const empty = draft[move.id] ? sets.findIndex(row => !row.weight && !row.reps && !row.seconds && !row.done) : 0;
              if (empty < 0) sets.push(reuseSet(set, move)); else sets[empty] = reuseSet(set, move);
              return { ...current, sets };
            })}>Use {describeSet(set)}</button>)}
        </div>}
        <div className="workout-exercise-actions">
          {mode !== "check-off" && <button type="button" onClick={() => update(move, current => ({ ...current, sets: [...current.sets, blankSet()] }))}>+ Add set</button>}
          <details><summary>Exercise note</summary><label>Note for {move.name}<textarea rows={2} value={draft[move.id]?.notes ?? ""}
            onChange={event => update(move, current => ({ ...current, notes: event.target.value }))} /></label></details>
          {recent.length > 0 && <details><summary>Progress history</summary><ol className="workout-progress-list">
            {recent.map((item, i) => <li key={`${item.log.id}-${i}`}><time dateTime={item.log.date}>{dateLabel(item.log.date)}</time>
              <span>{item.sets.map(describeSet).join(" / ")}{item.exercise.notes && <small>{item.exercise.notes}</small>}</span></li>)}
          </ol></details>}
        </div>
        </div>
      </section>;
    })}</div>
    <details><summary>Workout notes</summary><label>Notes for this workout<textarea value={notes} rows={2} onChange={event => setNotes(event.target.value)} /></label></details>
    {error && <p className="workout-error" role="alert">{error}</p>}
    <div className="workout-footer"><p>Set 1 starts with your last logged weight and reps. Clear both fields to skip it.</p>
      <button type="submit" className="workout-primary glass-button glass-button-primary" disabled={saving}>{saving ? "Saving…" : "Save workout"}</button></div>
  </form>;
}
