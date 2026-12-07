import { useState, type FormEvent } from "react";
import type { AthleticsBlockTemplateActivity, AthleticsLogMode, AthleticsPlannedExercise, AthleticsTrainingBlock } from "../../../database/db";
import { saveLogBlock, modeForExercise, type LogBlockInput } from "../services/workoutLogService";
import { offsetDate } from "../workoutLogDisplay";

function newExercise(): AthleticsPlannedExercise {
  return { id: crypto.randomUUID(), name: "", tracking: "load-reps", category: "hypertrophy", targetLabel: "", prescribedSets: 1 };
}

export function WorkoutBlockEditor({ block, routines, today, onSave }: {
  block?: AthleticsTrainingBlock; routines: AthleticsBlockTemplateActivity[]; today: string; onSave: (id: number) => void;
}) {
  const [draft, setDraft] = useState<LogBlockInput>(() => ({
    name: block?.name ?? "", startDate: block?.startDate ?? today, endDate: block?.endDate ?? offsetDate(today, 27), routines,
  }));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function updateRoutine(index: number, update: (routine: AthleticsBlockTemplateActivity) => AthleticsBlockTemplateActivity) {
    setDraft(current => ({ ...current, routines: current.routines.map((routine, i) => i === index ? update(routine) : routine) }));
  }
  function updateExercise(routine: number, exercise: number, patch: Partial<AthleticsPlannedExercise>) {
    updateRoutine(routine, item => ({ ...item, exercises: item.exercises.map((move, i) => i === exercise ? { ...move, ...patch } : move) }));
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const id = await saveLogBlock(draft, block?.logOnly ? block.id : undefined);
      onSave(id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save the block.");
    } finally { setBusy(false); }
  }

  return <form className="workout-stack" aria-label="Workout block editor" onSubmit={event => void submit(event)}>
    <section className="workout-panel workout-stack">
      <div><h2>{block?.logOnly ? "Edit workout block" : block ? "Copy an existing block" : "Build a workout block"}</h2>
        <p>{block && !block.logOnly ? "Use these routines as a starting point. The original block and Planner entries stay untouched."
          : "The dates control when these workouts appear in Log Workout. Saved sessions keep their original details."}</p></div>
      <div className="workout-fields block-dates">
        <label>Block name<input required value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} /></label>
        <label>Start date<input required type="date" value={draft.startDate} onChange={event => setDraft({ ...draft, startDate: event.target.value })} /></label>
        <label>End date<input required type="date" min={draft.startDate} value={draft.endDate} onChange={event => setDraft({ ...draft, endDate: event.target.value })} /></label>
      </div>
    </section>
    {draft.routines.map((routine, index) => <section className="workout-panel workout-stack" aria-label={routine.name || `Workout ${index + 1}`} key={routine.id}>
      <div className="workout-fields routine-heading">
        <label>Workout name<input required value={routine.name} onChange={event => updateRoutine(index, item => ({ ...item, name: event.target.value }))} /></label>
        <label>Type<select value={routine.kind === "volleyball" ? "volleyball" : "gym"} onChange={event => {
          const kind = event.target.value === "volleyball" ? "volleyball" : "gym";
          updateRoutine(index, item => ({ ...item, kind, volleyballType: kind === "volleyball" ? item.volleyballType ?? "practice" : undefined }));
        }}><option value="gym">Gym / other</option><option value="volleyball">Volleyball</option></select></label>
        <button type="button" className="workout-quiet" aria-label={`Remove workout ${routine.name || index + 1}`}
          onClick={() => setDraft(current => ({ ...current, routines: current.routines.filter(item => item.id !== routine.id) }))}>Remove workout</button>
      </div>
      {routine.exercises.map((exercise, position) => <div className="workout-editor-row workout-fields" key={exercise.id}>
        <label>Exercise name<input required value={exercise.name} onChange={event => updateExercise(index, position, { name: event.target.value })} /></label>
        <label>Track<select value={modeForExercise(exercise)} onChange={event => {
          const logMode = event.target.value as AthleticsLogMode;
          updateExercise(index, position, { logMode, tracking: logMode === "load-reps" ? "load-reps" : "completion", perSide: logMode === "check-off" ? false : exercise.perSide });
        }}><option value="load-reps">Weight &amp; reps</option><option value="timed">Seconds</option><option value="check-off">Check off</option></select></label>
        {modeForExercise(exercise) !== "check-off" && <label className="workout-check">
          <input type="checkbox" checked={!!exercise.perSide} onChange={event => updateExercise(index, position, { perSide: event.target.checked })} /> Left / right
        </label>}
        <div className="workout-row-actions">
          {[-1, 1].map(direction => <button key={direction} type="button" disabled={!routine.exercises[position + direction]}
            aria-label={`Move ${exercise.name || `exercise ${position + 1}`} ${direction === -1 ? "up" : "down"}`}
            onClick={() => updateRoutine(index, item => {
              const exercises = [...item.exercises];
              const next = position + direction;
              [exercises[position], exercises[next]] = [exercises[next], exercises[position]];
              return { ...item, exercises };
            })}>{direction === -1 ? "↑" : "↓"}</button>)}
          <button type="button" aria-label={`Remove ${exercise.name || `exercise ${position + 1}`}`}
            onClick={() => updateRoutine(index, item => ({ ...item, exercises: item.exercises.filter(move => move.id !== exercise.id) }))}>Remove</button>
        </div>
      </div>)}
      <button type="button" className="workout-add" onClick={() => updateRoutine(index, item => ({ ...item, exercises: [...item.exercises, newExercise()] }))}>+ Add exercise</button>
    </section>)}
    {error && <p role="alert" className="workout-error">{error}</p>}
    <div className="workout-footer">
      <button type="button" onClick={() => setDraft(current => ({ ...current, routines: [...current.routines,
        { id: crypto.randomUUID(), name: "", kind: "gym", focus: "", exercises: [] }] }))}>+ Add workout</button>
      <button className="workout-primary" type="submit" disabled={busy}>{busy ? "Saving…" : "Save block"}</button>
    </div>
  </form>;
}
