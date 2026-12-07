import {
  db, type AthleticsBlockTemplate, type AthleticsBlockTemplateActivity, type AthleticsLogMode,
  type AthleticsPlannedExercise, type AthleticsPlannedSession, type AthleticsSet, type AthleticsTrainingBlock,
  type AthleticsWorkout, type AthleticsWorkoutExercise, type PlannedActivity,
} from "../../../database/db";
import { isActivityCompleted, toDateKey } from "../../activities/services/activityLifecycle";
import { isValidDateKey } from "../../settings/services/backupRecordValidation";
import { visibleAthleticsBlockTemplates } from "./trainingBlockService";

export function getBlockRoutines(template?: AthleticsBlockTemplate): AthleticsBlockTemplateActivity[] {
  if (!template) return [];
  const [normalized] = visibleAthleticsBlockTemplates([template]);
  if (!normalized) return [];
  return [...new Map([...normalized.days.flatMap(day => day.activities), ...(normalized.activityLibrary ?? [])]
    .filter(routine => routine.kind !== "recovery").map(routine => [routine.id, routine])).values()];
}

export function blockForDate(blocks: AthleticsTrainingBlock[], date: string) {
  return blocks.filter(block => !block.deletedAt && date >= block.startDate && date <= block.endDate)
    .sort((a, b) => Number(!!b.logOnly) - Number(!!a.logOnly) || Number(b.active) - Number(a.active) ||
      b.updatedAt.localeCompare(a.updatedAt) || (b.id ?? 0) - (a.id ?? 0))[0];
}

export function modeForExercise(exercise: AthleticsPlannedExercise): AthleticsLogMode {
  return exercise.logMode ?? (exercise.tracking === "completion" ? "check-off" : "load-reps");
}

export type LogBlockInput = { name: string; startDate: string; endDate: string; routines: AthleticsBlockTemplateActivity[] };

export async function renameLogBlock(id: number, value: string) {
  const name = value.trim();
  if (!name) throw new Error("Enter a block name.");
  await db.transaction("rw", db.athleticsTrainingBlocks, db.athleticsBlockTemplates, async () => {
    const block = await db.athleticsTrainingBlocks.get(id);
    if (!block || block.deletedAt) throw new Error("This block is no longer available.");
    // A name change should not change which of two overlapping blocks is selected.
    await db.athleticsTrainingBlocks.update(id, { name });
    if (block.logOnly && block.templateId !== undefined) await db.athleticsBlockTemplates.update(block.templateId, { name });
  });
}

export async function removeLogBlock(id: number) {
  await db.transaction("rw", db.athleticsTrainingBlocks, async () => {
    const block = await db.athleticsTrainingBlocks.get(id);
    if (!block || block.deletedAt) throw new Error("This block is no longer available.");
    await db.athleticsTrainingBlocks.update(id, { deletedAt: new Date().toISOString() });
  });
}

export async function restoreLogBlock(id: number) {
  await db.athleticsTrainingBlocks.update(id, { deletedAt: undefined });
}

export async function saveLogBlock(input: LogBlockInput, editingId?: number) {
  const name = input.name.trim();
  if (!name) throw new Error("Enter a block name.");
  if (!isValidDateKey(input.startDate) || !isValidDateKey(input.endDate) || input.endDate < input.startDate) {
    throw new Error("Choose a valid start and end date.");
  }
  if (!input.routines.length || input.routines.some(routine => !routine.name.trim() || routine.exercises.some(exercise => !exercise.name.trim()))) {
    throw new Error("Name each workout and exercise before saving.");
  }
  const routineNames = input.routines.map(routine => key(routine.name));
  if (new Set(routineNames).size !== routineNames.length) throw new Error("Give each workout a different name.");
  const routines = input.routines.map(routine => ({ ...routine, name: routine.name.trim(),
    exercises: routine.exercises.map(exercise => ({ ...exercise, name: exercise.name.trim() })) }));
  return db.transaction("rw", db.athleticsTrainingBlocks, db.athleticsBlockTemplates, async () => {
    const block = editingId === undefined ? undefined : await db.athleticsTrainingBlocks.get(editingId);
    if (editingId !== undefined && (!block?.logOnly || !block.templateId || block.deletedAt)) throw new Error("This block is no longer editable.");
    const updatedAt = new Date().toISOString();
    const templatePatch = { name, activityLibrary: routines, updatedAt };
    let templateId = block?.templateId;
    if (templateId !== undefined) {
      if (!await db.athleticsBlockTemplates.update(templateId, templatePatch)) throw new Error("The workout template was not found.");
    } else {
      templateId = await db.athleticsBlockTemplates.add({
        ...templatePatch, key: crypto.randomUUID(), goal: "", weekCount: 1, days: [], phases: [], createdAt: updatedAt,
      });
    }
    const patch = { name, startDate: input.startDate, endDate: input.endDate, templateId, updatedAt };
    if (editingId !== undefined) {
      await db.athleticsTrainingBlocks.update(editingId, patch);
      return editingId;
    }
    return db.athleticsTrainingBlocks.add({ ...patch, key: crypto.randomUUID(), goal: "", active: true,
      logOnly: true, weekStartsOn: "sunday", createdAt: updatedAt });
  });
}

export type SetDraft = { id: string; weight: string; reps: string; seconds: string; side: "" | "left" | "right"; done: boolean };
export type ExerciseDraft = { sets: SetDraft[]; notes: string };
export const blankSet = (): SetDraft => ({ id: crypto.randomUUID(), weight: "", reps: "", seconds: "", side: "", done: false });
const key = (value: string) => value.trim().toLowerCase().replace(/\s+/g, " ");

function readNumber(value: string, label: string, integer = false) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || (integer && !Number.isSafeInteger(parsed))) {
    throw new Error(`Enter a valid ${label}.`);
  }
  return parsed;
}

function parseSets(draft: ExerciseDraft | undefined, move: AthleticsPlannedExercise, timestamp: string): AthleticsSet[] {
  return (draft?.sets ?? []).flatMap(set => {
    const mode = modeForExercise(move);
    const side = move.perSide && set.side ? set.side : undefined;
    const base = { id: set.id, completed: true, completedAt: timestamp, side };
    if (mode === "check-off") return set.done ? [{ ...base, weight: 0, reps: 0 }] : [];
    if (mode === "timed") {
      if (!set.seconds.trim()) return [];
      const durationSeconds = readNumber(set.seconds, `${move.name} duration`, true);
      if (!durationSeconds) throw new Error(`Enter a duration greater than zero for ${move.name}.`);
      return [{ ...base, weight: 0, reps: 0, durationSeconds }];
    }
    if (!set.reps.trim() && !set.weight.trim()) return [];
    const reps = readNumber(set.reps, `${move.name} rep count`, true);
    if (!reps) throw new Error(`Enter reps for ${move.name}, or clear the unused set.`);
    return [{ ...base, reps, weight: readNumber(set.weight, `${move.name} weight`) }];
  });
}

export async function saveWorkoutLog(input: {
  blockId: number; routineId: string; date: string; notes: string; exercises: Record<string, ExerciseDraft>;
}): Promise<number> {
  if (!isValidDateKey(input.date) || input.date > toDateKey(new Date())) throw new Error("Choose today or an earlier date.");
  return db.transaction("rw", db.athleticsTrainingBlocks, db.athleticsBlockTemplates, db.athleticsWorkouts, async () => {
    const block = await db.athleticsTrainingBlocks.get(input.blockId);
    if (!block?.templateId || block.deletedAt || input.date < block.startDate || input.date > block.endDate) {
      throw new Error("Choose a date within this block.");
    }
    const routine = getBlockRoutines(await db.athleticsBlockTemplates.get(block.templateId)).find(item => item.id === input.routineId);
    if (!routine) throw new Error("This workout is no longer in the block.");
    const timestamp = new Date().toISOString();
    const exercises = routine.exercises.flatMap<AthleticsWorkoutExercise>(move => {
      const draft = input.exercises[move.id];
      const sets = parseSets(draft, move, timestamp);
      const notes = draft?.notes.trim() || undefined;
      return sets.length || notes ? [{ id: move.id, name: move.name, sets, notes, logMode: modeForExercise(move),
        category: move.category, tracking: move.tracking, targetLabel: move.targetLabel, repRange: move.repRange }] : [];
    });
    return db.athleticsWorkouts.add({
      trainingBlockId: input.blockId, routineId: routine.id, name: routine.name,
      kind: routine.kind === "volleyball" ? "volleyball" : "gym", volleyballType: routine.volleyballType,
      status: "completed", date: input.date, exercises, notes: input.notes.trim() || undefined,
      startedAt: timestamp, updatedAt: timestamp, completedAt: timestamp, personalRecords: [],
    });
  });
}

export function exerciseHistory(workouts: AthleticsWorkout[], exercise: Pick<AthleticsPlannedExercise, "id" | "name">, through: string) {
  return workouts.filter(log => !log.deletedAt && log.status === "completed" && log.date <= through)
    .sort((a, b) => b.date.localeCompare(a.date) || (b.id ?? 0) - (a.id ?? 0))
    .flatMap(log => log.exercises.filter(move => move.id === exercise.id || key(move.name) === key(exercise.name))
      .filter(move => move.notes || move.sets.some(set => set.completed))
      .map(move => ({ log, exercise: move, sets: move.sets.filter(set => set.completed) })));
}

export type CalendarEntry = { key: string; date: string; name: string; workout?: AthleticsWorkout; legacyId?: number };

export function workoutCalendarEntries(workouts: AthleticsWorkout[], sessions: AthleticsPlannedSession[], activities: PlannedActivity[]): CalendarEntry[] {
  const completed = workouts.filter(log => log.status === "completed" && !log.deletedAt);
  const associated = new Set(completed.flatMap(log => log.plannedActivityId === undefined ? [] : [log.plannedActivityId]));
  const byId = new Map(activities.map(activity => [activity.id, activity]));
  return [
    ...completed.map(workout => ({ key: `workout-${workout.id}`, name: workout.name, date: workout.date, workout })),
    ...sessions.flatMap(session => {
      const task = session.plannedActivityId && byId.get(session.plannedActivityId);
      if (!task || session.deletedAt || session.kind === "recovery" || task.deletedAt || associated.has(session.plannedActivityId!) || !isActivityCompleted(task)) return [];
      const completedAt = task.completedAt;
      const timestamp = completedAt && Date.parse(completedAt);
      const date = completedAt && isValidDateKey(completedAt) ? completedAt :
        typeof timestamp === "number" && Number.isFinite(timestamp) ? toDateKey(new Date(timestamp)) : session.date;
      return [{ key: `legacy-${session.id}`, legacyId: session.id, name: session.name, date }];
    }),
  ];
}
