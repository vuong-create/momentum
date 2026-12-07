import "fake-indexeddb/auto";
import { beforeEach, expect, it } from "vitest";
import { db, type AthleticsBlockTemplateActivity } from "../../../database/db";
import { completePlannedActivity, correctCompletionDate } from "../../activities/services/activityService";
import { createMomentumBackup, restoreMomentumBackup } from "../../settings/services/backupService";
import { ensureAthleticsBlockTemplates, scheduleAthleticsTrainingBlock } from "./trainingBlockService";
import { blankSet, blockForDate, exerciseHistory, getBlockRoutines, removeLogBlock, renameLogBlock, restoreLogBlock,
  saveLogBlock, saveWorkoutLog, workoutCalendarEntries, type LogBlockInput } from "./workoutLogService";

beforeEach(async () => { await db.transaction("rw", db.tables, async () => { for (const table of db.tables) await table.clear(); }); });

const routine: AthleticsBlockTemplateActivity = { id: "upper", kind: "gym", name: "Upper A", focus: "", exercises: [
  { id: "press", name: "Incline Chest Machine", prescribedSets: 1, targetLabel: "", category: "hypertrophy", tracking: "load-reps" },
  { id: "hold", name: "Lunge hold", prescribedSets: 1, targetLabel: "", category: "explosive", tracking: "completion", logMode: "timed", perSide: true },
  { id: "pogo", name: "Pogo Circuit", prescribedSets: 1, targetLabel: "", category: "explosive", tracking: "completion" },
] };
const input: LogBlockInput = { name: "November", startDate: "2020-11-02", endDate: "2020-11-30", routines: [routine] };

it("saves local workout snapshots and backs them up without creating Planner tasks or XP", async () => {
  const blockId = await saveLogBlock(input);
  const id = await saveWorkoutLog({ blockId, routineId: routine.id, date: "2020-11-04", notes: "Unplanned gym day", exercises: {
    press: { sets: [{ ...blankSet(), weight: "75", reps: "6" }, { ...blankSet(), weight: "65", reps: "8" }, blankSet()], notes: "Go up next time" },
    hold: { sets: [{ ...blankSet(), seconds: "45", side: "right" }, { ...blankSet(), seconds: "25", side: "left" }], notes: "" },
    pogo: { sets: [{ ...blankSet(), done: true }], notes: "" },
  } });
  await saveLogBlock({ ...input, routines: [{ ...routine, name: "Push", exercises: [{ ...routine.exercises[0], name: "Incline Press" }] }] }, blockId);
  const log = (await db.athleticsWorkouts.get(id))!;
  expect(log).toMatchObject({ date: "2020-11-04", name: "Upper A", notes: "Unplanned gym day" });
  expect(log.exercises[0]).toMatchObject({ name: "Incline Chest Machine", notes: "Go up next time",
    sets: [{ weight: 75, reps: 6 }, { weight: 65, reps: 8 }] });
  expect(log.exercises[1].sets).toMatchObject([{ durationSeconds: 45, side: "right" }, { durationSeconds: 25, side: "left" }]);
  expect(log.exercises[2].sets[0].completed).toBe(true);
  expect(exerciseHistory([log], { id: "press", name: "Incline Press" }, "2020-11-05")).toHaveLength(1);
  expect(exerciseHistory([log], routine.exercises[0], "2020-11-03")).toHaveLength(0);
  expect(await db.plannedActivities.count()).toBe(0);
  expect(await db.xpEvents.count()).toBe(0);
  expect(await db.athleticsPlannedSessions.count()).toBe(0);
  const backup = await createMomentumBackup();
  await db.athleticsWorkouts.clear();
  await restoreMomentumBackup(backup);
  expect(await db.athleticsWorkouts.get(id)).toEqual(log);
});

it("honors block dates and refuses partial sets without saving the workout", async () => {
  const blockId = await saveLogBlock(input);
  const blocks = await db.athleticsTrainingBlocks.toArray();
  expect(blockForDate(blocks, "2020-11-01")).toBeUndefined();
  expect(blockForDate(blocks, "2020-11-02")?.id).toBe(blockId);
  expect(blockForDate(blocks, "2020-12-01")).toBeUndefined();
  await expect(saveWorkoutLog({ blockId, routineId: routine.id, date: "2020-12-01", notes: "", exercises: {} })).rejects.toThrow("within this block");
  await expect(saveWorkoutLog({ blockId, routineId: routine.id, date: "2020-11-02", notes: "", exercises: {
    press: { sets: [{ ...blankSet(), weight: "75" }], notes: "" },
  } })).rejects.toThrow("Enter reps");
  expect(await db.athleticsWorkouts.count()).toBe(0);
});

it("can rename, remove, and restore a block without rewriting logged workouts", async () => {
  const blockId = await saveLogBlock(input);
  const logId = await saveWorkoutLog({ blockId, routineId: routine.id, date: "2020-11-04", notes: "", exercises: {} });
  const workout = await db.athleticsWorkouts.get(logId);
  await renameLogBlock(blockId, " Renamed ");
  expect((await db.athleticsTrainingBlocks.get(blockId))?.name).toBe("Renamed");
  await removeLogBlock(blockId);
  expect(blockForDate(await db.athleticsTrainingBlocks.toArray(), "2020-11-04")).toBeUndefined();
  expect(await db.athleticsWorkouts.get(logId)).toEqual(workout);
  await restoreLogBlock(blockId);
  expect(blockForDate(await db.athleticsTrainingBlocks.toArray(), "2020-11-04")?.name).toBe("Renamed");
});

it("can copy legacy forms without changing their Planner entries or dropping completed sessions", async () => {
  const templateId = await ensureAthleticsBlockTemplates();
  const previous = await scheduleAthleticsTrainingBlock(templateId, { name: "Legacy", startDate: "2020-11-01", weekCount: 1 });
  const sessions = await db.athleticsPlannedSessions.toArray();
  const upper = sessions.find(item => item.name === "Upper A")!;
  await completePlannedActivity(upper.plannedActivityId!, upper.date);
  await correctCompletionDate(upper.plannedActivityId!, "2020-11-04");
  const tasks = await db.plannedActivities.toArray();
  const xp = await db.xpEvents.toArray();
  const blockId = await saveLogBlock({ ...input, routines: getBlockRoutines(await db.athleticsBlockTemplates.get(templateId)) });
  expect(previous.blockId).not.toBe(blockId);
  expect(await db.plannedActivities.toArray()).toEqual(tasks);
  expect(await db.xpEvents.toArray()).toEqual(xp);
  expect(workoutCalendarEntries([], sessions, tasks)).toMatchObject([{ name: "Upper A", date: "2020-11-04" }]);
});
