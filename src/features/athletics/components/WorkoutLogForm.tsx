import { useRef, useState, type FormEvent } from "react";
import type { AthleticsBlockTemplateActivity, AthleticsPlannedExercise, AthleticsSet, AthleticsWorkout } from "../../../database/db";
import { blankSet, exerciseHistory, modeForExercise, saveWorkoutLog, type ExerciseDraft, type SetDraft } from "../services/workoutLogService";
import { dateLabel, describeSet } from "../workoutLogDisplay";

function reuseSet(previous: AthleticsSet, move: AthleticsPlannedExercise): SetDraft {
  const mode = modeForExercise(move);
  return { ...blankSet(), side: move.perSide ? previous.side ?? "" : "",
    weight: mode === "load-reps" && previous.weight ? String(previous.weight) : "",
    reps: mode === "load-reps" && previous.reps ? String(previous.reps) : "",
    seconds: mode === "timed" && previous.durationSeconds ? String(previous.durationSeconds) : "",
    done: mode === "check-off",
  };
}

export default function WorkoutLogForm({ routine, date, blockId, workouts, onSaved }: {
  routine: AthleticsBlockTemplateActivity; date: string; blockId: number; workouts: AthleticsWorkout[];
  onSaved: (id: number, name: string, date: string) => void;
}) {
  const [draft, setDraft] = useState<Record<string, ExerciseDraft>>(() => Object.fromEntries(
    routine.exercises.map(move => [move.id, { sets: [blankSet()], notes: "" }]),
  ));
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);

  function update(move: AthleticsPlannedExercise, change: (current: ExerciseDraft) => ExerciseDraft) {
    setDraft(current => ({ ...current, [move.id]: change(current[move.id] ?? { sets: [blankSet()], notes: "" }) }));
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
      const id = await saveWorkoutLog({ blockId, routineId: routine.id, date, exercises: draft, notes });
      onSaved(id, routine.name, date);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save the workout.");
    } finally { pending.current = false; setSaving(false); }
  }

  return <form className="workout-stack" aria-label={`Log ${routine.name}`} onSubmit={event => void submit(event)}>
    {routine.exercises.map((move, index) => {
      const recent = exerciseHistory(workouts, move, date);
      const last = recent[0];
      const rows = draft[move.id]?.sets ?? [];
      const mode = modeForExercise(move);
      return <section className="workout-exercise" key={move.id} aria-label={move.name}>
        <div className="workout-exercise-title">
          <span className="workout-index font-pixel" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          <div><h3>{move.name}</h3>
            {last ? <p><strong>Last · {dateLabel(last.log.date, { month: "short", day: "numeric" })}</strong>
              {last.sets.length ? ` · ${last.sets.map(describeSet).join(" / ")}` : ""}
              {last.exercise.notes && <span className="workout-note-copy">{last.exercise.notes}</span>}</p>
              : <p>No previous sets logged</p>}
          </div>
        </div>
        {last?.sets.length > 0 && mode !== "check-off" && <div className="workout-row-actions">
          {last.sets.map(set => <button type="button" key={set.id} aria-label={`Copy ${move.name} ${describeSet(set)}`}
            onClick={() => update(move, current => {
              const sets = [...current.sets];
              const empty = sets.findIndex(row => !row.weight && !row.reps && !row.seconds && !row.done);
              if (empty < 0) sets.push(reuseSet(set, move)); else sets[empty] = reuseSet(set, move);
              return { ...current, sets };
            })}>Use {describeSet(set)}</button>)}
        </div>}
        {rows.map((set, position) => <div className="workout-set-row workout-fields" key={set.id}>
          {mode === "load-reps" && <><label>Weight<input type="number" min="0" step="any" inputMode="decimal"
            aria-label={`${move.name} set ${position + 1} weight`} value={set.weight} onChange={event => patchSet(move, set.id, { weight: event.target.value })} /></label>
            <label>Reps<input type="number" min="1" step="1" inputMode="numeric" aria-label={`${move.name} set ${position + 1} reps`}
              value={set.reps} onChange={event => patchSet(move, set.id, { reps: event.target.value })} /></label></>}
          {mode === "timed" && <label>Seconds<input type="number" min="1" step="1" inputMode="numeric"
            aria-label={`${move.name} set ${position + 1} seconds`} value={set.seconds} onChange={event => patchSet(move, set.id, { seconds: event.target.value })} /></label>}
          {move.perSide && mode !== "check-off" && <label>Side<select aria-label={`${move.name} set ${position + 1} side`} value={set.side}
            onChange={event => patchSet(move, set.id, { side: event.target.value as SetDraft["side"] })}>
            <option value="">Both / N/A</option><option value="left">Left</option><option value="right">Right</option>
          </select></label>}
          {mode === "check-off" && <label className="workout-check"><input type="checkbox" checked={set.done} aria-label={`Mark ${move.name} done`}
            onChange={event => patchSet(move, set.id, { done: event.target.checked })} /> Done</label>}
          {rows.length > 1 && <button type="button" aria-label={`Remove ${move.name} set ${position + 1}`}
            onClick={() => update(move, current => ({ ...current, sets: current.sets.filter(row => row.id !== set.id) }))}>Remove</button>}
        </div>)}
        <div className="workout-exercise-actions">
          {mode !== "check-off" && <button type="button" onClick={() => update(move, current => ({ ...current, sets: [...current.sets, blankSet()] }))}>+ Add set</button>}
          <details><summary>Exercise note</summary><label>Note for {move.name}<textarea rows={2} value={draft[move.id]?.notes ?? ""}
            onChange={event => update(move, current => ({ ...current, notes: event.target.value }))} /></label></details>
          {recent.length > 0 && <details><summary>Progress history</summary><ol className="workout-progress-list">
            {recent.map((item, i) => <li key={`${item.log.id}-${i}`}><time dateTime={item.log.date}>{dateLabel(item.log.date)}</time>
              <span>{item.sets.map(describeSet).join(" / ")}{item.exercise.notes && <small>{item.exercise.notes}</small>}</span></li>)}
          </ol></details>}
        </div>
      </section>;
    })}
    <label>Workout notes <textarea value={notes} rows={2} onChange={event => setNotes(event.target.value)} /></label>
    {error && <p className="workout-error" role="alert">{error}</p>}
    <div className="workout-footer"><p>Blank sets are skipped. You can also save the session without set details.</p>
      <button type="submit" className="workout-primary" disabled={saving}>{saving ? "Saving…" : "Save workout"}</button></div>
  </form>;
}
