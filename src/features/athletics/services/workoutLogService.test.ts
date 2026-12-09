import "fake-indexeddb/auto";
import { beforeEach, expect, it } from "vitest";
import { db, type AthleticsBlockTemplateActivity } from "../../../database/db";
import { completePlannedActivity, correctCompletionDate, createPlannedActivity } from "../../activities/services/activityService";
import { getActivitiesForMonth, getActivitiesForWeek } from "../../planner/services/plannerService";
import { readHabitViews, saveAtlasHabit, setHabitCategoryPillar, setHabitCheckIn } from "../../progress/habitAtlas";
import { createMomentumBackup, restoreMomentumBackup } from "../../settings/services/backupService";
import { restoreAthleticsWorkout, softDeleteAthleticsWorkout } from "./athleticsService";
import { ensureAthleticsBlockTemplates, scheduleAthleticsTrainingBlock } from "./trainingBlockService";
import { blankSet, blockForDate, exerciseHistory, getBlockRoutines, moveWorkoutCalendarEntry, removeLogBlock, renameLogBlock, restoreLogBlock,
  saveLogBlock, saveWorkoutLog, workoutCalendarEntries, type LogBlockInput } from "./workoutLogService";

beforeEach(async () => { await db.transaction("rw", db.tables, async () => { for (const table of db.tables) await table.clear(); }); });

const routine: AthleticsBlockTemplateActivity = { id: "upper", kind: "gym", name: "Upper A", focus: "", exercises: [
  { id: "press", name: "Incline Chest Machine", prescribedSets: 1, targetLabel: "", category: "hypertrophy", tracking: "load-reps" },
  { id: "hold", name: "Lunge hold", prescribedSets: 1, targetLabel: "", category: "explosive", tracking: "completion", logMode: "timed", perSide: true },
  { id: "pogo", name: "Pogo Circuit", prescribedSets: 1, targetLabel: "", category: "explosive", tracking: "completion" },
] };
const input: LogBlockInput = { name: "November", startDate: "2020-11-02", endDate: "2020-11-30", routines: [routine] };

it("saves the workout and one Athletics XP award together without creating Planner tasks", async () => {
  const blockId = await saveLogBlock(input);
  const { id, xpAwarded } = await saveWorkoutLog({ blockId, routineId: routine.id, date: "2020-11-04", notes: "Unplanned gym day", exercises: {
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
  expect(xpAwarded).toBe(20);
  expect(await db.xpEvents.toArray()).toMatchObject([{ id: log.xpEventId, amount: 20, pillar: "athletics",
    scope: "pillar", sourceId: String(id), date: "2020-11-04", description: "Upper A" }]);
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
  expect(await db.xpEvents.count()).toBe(0);
});

it("can rename, remove, and restore a block without rewriting logged workouts", async () => {
  const blockId = await saveLogBlock(input);
  const { id: logId } = await saveWorkoutLog({ blockId, routineId: routine.id, date: "2020-11-04", notes: "", exercises: {} });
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

it("keeps legacy block tasks off the agenda without changing history or ordinary Athletics tasks", async () => {
  const templateId = await ensureAthleticsBlockTemplates();
  await scheduleAthleticsTrainingBlock(templateId, { name: "Legacy", startDate: "2020-11-01", weekCount: 1 });
  const sessions = await db.athleticsPlannedSessions.toArray();
  const upper = sessions.find(item => item.name === "Upper A")!;
  await completePlannedActivity(upper.plannedActivityId!, upper.date);
  await createPlannedActivity({ title: "Manual gym task", pillar: "athletics", scheduledDate: "2020-11-04" });
  const tasks = await db.plannedActivities.toArray();
  const xp = await db.xpEvents.toArray();

  expect((await getActivitiesForWeek("2020-11-01")).map(task => task.title)).toEqual(["Manual gym task"]);
  expect((await getActivitiesForMonth("2020-11")).map(task => task.title)).toEqual(["Manual gym task"]);
  await moveWorkoutCalendarEntry({ legacyId: upper.id }, "2020-11-06");
  expect(workoutCalendarEntries([], await db.athleticsPlannedSessions.toArray(), tasks)).toMatchObject([{ name: "Upper A", date: "2020-11-06" }]);
  expect(await db.plannedActivities.toArray()).toEqual(tasks);
  expect(await db.xpEvents.toArray()).toEqual(xp);
});

it("moves a saved workout within its block without changing sets, notes, or its recorded timestamp", async () => {
  const blockId = await saveLogBlock(input);
  const { id } = await saveWorkoutLog({ blockId, routineId: routine.id, date: "2020-11-04", notes: "Workout notes", exercises: {
    press: { sets: [{ ...blankSet(), weight: "75", reps: "6" }], notes: "Progressed" },
  } });
  const workout = (await db.athleticsWorkouts.get(id))!;
  await expect(moveWorkoutCalendarEntry({ workout }, "2020-12-01")).rejects.toThrow("within its block");
  await expect(moveWorkoutCalendarEntry({ workout }, "2999-01-01")).rejects.toThrow("today or an earlier");
  await moveWorkoutCalendarEntry({ workout }, "2020-11-09");
  expect(await db.athleticsWorkouts.get(id)).toEqual({ ...workout, date: "2020-11-09", updatedAt: expect.any(String) });
  expect(await db.athleticsWorkouts.count()).toBe(1);
  expect(await db.plannedActivities.count()).toBe(0);
  expect(await db.xpEvents.toArray()).toMatchObject([{ id: workout.xpEventId, amount: 20, date: "2020-11-09" }]);
  await softDeleteAthleticsWorkout(id);
  expect((await db.xpEvents.get(workout.xpEventId!))?.voidedAt).toBeTruthy();
  await restoreAthleticsWorkout(id);
  const restoredXP = await db.xpEvents.toArray();
  expect(restoredXP).toMatchObject([{ id: workout.xpEventId, amount: 20, date: "2020-11-09" }]);
  expect(restoredXP[0]?.voidedAt).toBeUndefined();
});

it("uses the existing tournament reward even when no sets are needed", async () => {
  const tournament: AthleticsBlockTemplateActivity = { ...routine, kind: "volleyball", volleyballType: "tournament", exercises: [] };
  const blockId = await saveLogBlock({ ...input, routines: [tournament] });
  await saveAtlasHabit({ title: "Lift", category: "Fitness", options: [], weekdays: [3], start: "2020-11-02" });
  const { xpAwarded, liftCheckedIn } = await saveWorkoutLog({ blockId, routineId: routine.id, date: "2020-11-04", notes: "", exercises: {} });
  expect(liftCheckedIn).toBe(false);
  expect((await readHabitViews())[0].entries.size).toBe(0);
  expect(xpAwarded).toBe(50);
  expect(await db.xpEvents.toArray()).toMatchObject([{ amount: 50, actionType: "volleyball-tournament" }]);
});

it("checks off only Lift on the actual gym date, once, and preserves a manual option", async () => {
  const blockId = await saveLogBlock(input);
  await setHabitCategoryPillar("Fitness", "athletics");
  const habit = { category: "Fitness", options: ["Upper body"], weekdays: [1], start: "2020-11-02" };
  const liftId = await saveAtlasHabit({ ...habit, title: "  LiFt  " });
  const otherId = await saveAtlasHabit({ ...habit, title: "Lift more" });
  await setHabitCheckIn(liftId, "2020-11-02", { option: "Upper body" });
  const log = { blockId, routineId: routine.id, notes: "", exercises: {} };
  expect((await saveWorkoutLog({ ...log, date: "2020-11-02" })).liftCheckedIn).toBe(false);
  expect((await saveWorkoutLog({ ...log, date: "2020-11-04" })).liftCheckedIn).toBe(true);
  expect((await saveWorkoutLog({ ...log, date: "2020-11-04" })).liftCheckedIn).toBe(false);
  expect((await db.habits.get(liftId))?.checkIns).toEqual({ "2020-11-02": { option: "Upper body" }, "2020-11-04": {} });
  expect((await db.habits.get(otherId))?.checkIns).toBeUndefined();
  expect(await db.xpEvents.filter(event => event.actionType === "habit-check-in" && event.date === "2020-11-04").count()).toBe(1);
  expect(await db.plannedActivities.count()).toBe(0);
});
