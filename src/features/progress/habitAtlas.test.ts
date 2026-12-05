import "fake-indexeddb/auto";
import { beforeEach, expect, it } from "vitest";
import { db } from "../../database/db";
import { getActivitiesForWeek } from "../planner/services/plannerService";
import { createMomentumBackup, restoreMomentumBackup } from "../settings/services/backupService";
import { habitTotals, summarizeHabits } from "./habitAnalytics";
import { buildHabitViews, habitDay, readHabitViews, saveAtlasHabit, setHabitCheckIn, streakFor } from "./habitAtlas";
import { habitDayTask, saveHabit, sunday } from "./habitService";

beforeEach(async () => { await db.transaction("rw", db.tables, async () => { for (const table of db.tables) await table.clear(); }); });

it("keeps legacy check-ins without putting habits into Planner or reissuing XP", async () => {
  const day = "2020-11-03";
  const legacy = await saveHabit("Read", "happiness", "2020-11-01", { days: [2, 4] });
  await habitDayTask(legacy, day, true);
  expect(await getActivitiesForWeek(sunday(day))).toEqual([]);
  expect((await readHabitViews())[0].entries.has(day)).toBe(true);
  await setHabitCheckIn(legacy, day, null);
  expect((await readHabitViews())[0].entries.has(day)).toBe(false);
  expect(await db.plannedActivities.count()).toBe(1);
  expect(await db.xpEvents.count()).toBe(1);
});

it("saves one entry per date, announces a milestone once, and restores options from backup", async () => {
  const id = await saveAtlasHabit({ title: "Read", category: "Learning", icon: "journal", start: "2020-11-01", weekdays: [2], options: ["10 pages", "20 pages"] });
  await saveAtlasHabit({ title: "Read", category: "Books", start: "2020-11-01", weekdays: [2], options: ["10 pages", "20 pages"] }, id);
  const day = "2020-11-03";
  await expect(setHabitCheckIn(id, day, { option: "10 pages" })).resolves.toEqual(["First Check-In"]);
  await expect(setHabitCheckIn(id, day, { option: "20 pages" })).resolves.toEqual([]);
  await setHabitCheckIn(id, day, null);
  await expect(setHabitCheckIn(id, day, { option: "20 pages" })).resolves.toEqual([]);
  const backup = await createMomentumBackup();
  await db.habits.clear();
  await restoreMomentumBackup(backup);
  const [read] = await readHabitViews();
  expect(read.habit.icon).toBe("journal");
  expect([...read.entries]).toEqual([[day, { option: "20 pages" }]]);
  expect(await db.xpEvents.count()).toBe(0);
});

it("doesn't break a streak on off days or before today is over", () => {
  const [view] = buildHabitViews([{ id: 1, title: "Read", pillar: "core", periods: [{ from: "2020-11-01", weekdays: [1, 3, 5] }],
    checkIns: { "2020-11-02": {}, "2020-11-04": {} } }], [], []);
  expect(streakFor(view, "2020-11-05")).toMatchObject({ current: 2, best: 2 });
  expect(streakFor(view, "2020-11-06")).toMatchObject({ current: 2, best: 2, pending: true });
  expect(streakFor(view, "2020-11-07")).toMatchObject({ current: 0, best: 2 });
  expect(habitTotals([view], ["2020-11-02", "2020-11-03", "2020-11-04", "2020-11-06"], "2020-11-06"))
    .toEqual({ logged: 2, due: 2, onSchedule: 2, rate: 100 });
});

it("keeps legacy flexible habits optional and summarizes honest option totals and pairings", () => {
  const checkIns = Object.fromEntries([1, 2, 3, 4, 5].map(day => [`2020-11-0${day}`, { option: "10 pages" }]));
  const views = buildHabitViews([
    { id: 1, title: "Read", pillar: "core", periods: [{ from: "2020-11-01", target: 3 }], checkIns },
    { id: 2, title: "Stretch", pillar: "core", periods: [{ from: "2020-11-01", weekdays: [0, 1, 2, 3, 4] }], checkIns },
  ], [], []);
  expect(habitDay(views[0], "2020-11-04")).toBe("optional");
  expect(streakFor(views[0], "2020-11-05")).toMatchObject({ current: 0, total: 5 });
  const report = summarizeHabits(views, "2020-11-05", 12);
  expect(report.totals).toEqual({ logged: 10, due: 5, onSchedule: 5, rate: 100 });
  expect(report.options[0].options).toEqual([["10 pages", 5]]);
  expect(report.pairs[0]).toMatchObject({ together: 5, sample: 5 });
});
