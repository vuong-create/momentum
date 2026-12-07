import "fake-indexeddb/auto";
import { beforeEach, expect, it } from "vitest";
import { db } from "../../database/db";
import { getActivitiesForWeek } from "../planner/services/plannerService";
import { createMomentumBackup, restoreMomentumBackup } from "../settings/services/backupService";
import { getXPBreakdown } from "../xp/XPService";
import { HABIT_CHECK_IN_XP } from "../xp/habitXP";
import { habitTotals, summarizeHabits } from "./habitAnalytics";
import { buildHabitViews, habitDay, readHabitCategoryPillars, readHabitViews, saveAtlasHabit, setHabitCategoryPillar,
  setHabitCheckIn, streakFor } from "./habitAtlas";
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

it("routes new check-ins to category pillars without backfilling or duplicating XP", async () => {
  const start = "2020-11-01";
  const id = await saveAtlasHabit({ title: "Stretch", category: "Wellness", start,
    weekdays: [0, 1, 2, 3, 4, 5, 6], options: ["5 minutes", "10 minutes"] });
  const second = await saveAtlasHabit({ title: "Walk", category: "Wellness", start, weekdays: [1, 2, 3], options: [] });
  const firstDay = "2020-11-02";
  const awardDay = "2020-11-03";
  const nextDay = "2020-11-04";
  const totals = async () => getXPBreakdown(await db.xpEvents.toArray());
  await setHabitCheckIn(id, firstDay, { option: "5 minutes" });
  await setHabitCategoryPillar(" wellness ", "athletics");
  await setHabitCheckIn(id, firstDay, { option: "10 minutes" });
  expect((await totals()).totalXP).toBe(0);

  await setHabitCheckIn(id, awardDay, { option: "5 minutes" });
  await setHabitCheckIn(id, awardDay, { option: "10 minutes" });
  await setHabitCheckIn(second, awardDay, {});
  expect((await totals()).contributions).toContainEqual(expect.objectContaining({ pillar: "athletics", xp: 2 * HABIT_CHECK_IN_XP }));

  await setHabitCategoryPillar("Wellness", "finance");
  await setHabitCheckIn(id, awardDay, null);
  expect((await totals()).totalXP).toBe(HABIT_CHECK_IN_XP);
  await setHabitCheckIn(id, awardDay, { option: "5 minutes" });
  await setHabitCheckIn(id, nextDay, { option: "10 minutes" });
  expect(await db.xpEvents.count()).toBe(3);
  const backup = await createMomentumBackup();
  await db.appSettings.clear();
  await restoreMomentumBackup(backup);
  expect(await readHabitCategoryPillars()).toEqual(new Map([["wellness", "finance"]]));
  expect((await totals()).contributions).toEqual(expect.arrayContaining([
    expect.objectContaining({ pillar: "athletics", xp: 2 * HABIT_CHECK_IN_XP }),
    expect.objectContaining({ pillar: "finance", xp: HABIT_CHECK_IN_XP }),
  ]));
  await setHabitCategoryPillar("Wellness", null);
  await setHabitCheckIn(id, "2020-11-05", { option: "5 minutes" });
  expect((await totals()).totalXP).toBe(3 * HABIT_CHECK_IN_XP);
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
