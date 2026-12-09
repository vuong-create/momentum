import { test, expect } from "@playwright/test";

test("log a workout, check off Lift on its actual date, and prefill the previous set", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.clock.install({ time: new Date("2026-11-18T12:00:00-05:00") });
  await page.goto("/athletics");
  await page.evaluate(async () => {
    const path = "/src/features/progress/habitAtlas.ts";
    const { saveAtlasHabit } = await import(/* @vite-ignore */ path);
    await saveAtlasHabit({ title: "Lift", category: "Wellness", options: [], weekdays: [2, 3], start: "2026-11-01" });
  });
  await page.getByRole("navigation", { name: "Athletics sections" }).getByRole("button", { name: "Build / Edit Block" }).click();
  const editor = page.getByRole("form", { name: "Workout block editor" });
  await editor.getByLabel("Block name").fill("November strength");
  await editor.getByLabel("Start date").fill("2026-11-01");
  await editor.getByLabel("End date").fill("2026-11-30");
  await editor.getByRole("button", { name: "+ Add workout" }).click();
  await editor.getByLabel("Workout name").fill("Upper A");
  await editor.getByRole("button", { name: "+ Add exercise" }).click();
  await editor.getByLabel("Exercise name").fill("Incline Chest Machine");
  await editor.getByRole("button", { name: "Save block" }).click();

  await page.getByLabel("Workout date", { exact: true }).fill("2026-11-17");
  const lift = page.getByRole("region", { name: "Incline Chest Machine" });
  await expect(lift.getByLabel(/set 1 weight/)).toHaveValue("");
  await lift.getByLabel(/set 1 weight/).fill("75");
  await lift.getByLabel(/set 1 reps/).fill("6");
  await lift.getByRole("button", { name: "Details for Incline Chest Machine" }).click();
  await lift.getByRole("button", { name: "+ Add set" }).click();
  await lift.getByLabel(/set 2 weight/).fill("65");
  await lift.getByLabel(/set 2 reps/).fill("8");
  await lift.getByText("Exercise note", { exact: true }).click();
  await lift.getByLabel("Note for Incline Chest Machine").fill("Go up next time");
  await page.getByRole("button", { name: "Save workout" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Lift checked off" })).toBeAttached();
  await expect(page.getByRole("status").filter({ hasText: "+20 Athletics XP" })).toBeAttached();
  const lifetime = page.locator(".athletics-page-header").getByRole("status");
  await expect(lifetime).toHaveText("1 workout completed");
  const entry = page.getByRole("button", { name: "Upper A on 2026-11-17" });
  await expect(entry).toBeVisible();
  await expect(page.getByRole("region", { name: "Workout details" })).toContainText("75 × 6 / 65 × 8");
  await page.reload();
  await expect(lift.getByText("Last: 75 × 6 +1")).toBeVisible();
  await expect(lift.getByLabel(/set 1 weight/)).toHaveValue("75");
  await expect(lift.getByLabel(/set 1 reps/)).toHaveValue("6");
  await page.getByLabel("Workout date", { exact: true }).fill("2026-11-16");
  await expect(lift.getByLabel(/set 1 weight/)).toHaveValue("");
  await page.getByLabel("Workout date", { exact: true }).fill("2026-11-18");
  await expect(lift.getByLabel(/set 1 weight/)).toHaveValue("75");
  await lift.getByRole("button", { name: "Details for Incline Chest Machine" }).click();
  await expect(lift.getByText("Go up next time", { exact: true }).filter({ visible: true })).toBeVisible();
  await lift.getByRole("button", { name: "Copy Incline Chest Machine 65 × 8" }).click();
  await expect(lift.getByLabel(/set 1 weight/)).toHaveValue("65");
  await expect(lift.getByLabel(/set 1 reps/)).toHaveValue("8");
  await expect(entry).toBeVisible();
  const counts = await page.evaluate(async () => {
    const file = "/src/database/db.ts";
    const { db } = await import(/* @vite-ignore */ file);
    const [habit] = await db.habits.toArray();
    return [await db.plannedActivities.count(), await db.xpEvents.count(), await db.athleticsWorkouts.count(), habit.checkIns];
  });
  expect(counts).toEqual([0, 1, 1, { "2026-11-17": {} }]);

  await page.getByRole("navigation", { name: "Athletics sections" }).getByRole("button", { name: "Build / Edit Block" }).click();
  await page.getByRole("button", { name: "Rename block", exact: true }).click();
  await page.getByLabel("New block name").fill("November lifting");
  await page.getByRole("button", { name: "Save name" }).click();
  await expect(page.getByRole("option", { name: /November lifting/ })).toBeAttached();
  await page.getByRole("button", { name: "Delete block", exact: true }).click();
  await page.getByRole("button", { name: "Confirm delete block", exact: true }).click();
  await expect(page.getByRole("option", { name: /November lifting/ })).toHaveCount(0);
  await page.getByRole("navigation", { name: "Athletics sections" }).getByRole("button", { name: "Log Workout", exact: true }).click();
  await expect(page.getByText(/No workout forms are available/)).toBeVisible();
  await expect(entry).toBeVisible();
  await page.getByRole("button", { name: "Undo block deletion" }).click();
  await expect(lifetime).toHaveText("1 workout completed");
  await expect(lift.getByLabel(/set 1 weight/)).toBeVisible();
});

test("nine collapsed exercise rows fit in the initial phone and desktop view", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-11-18T12:00:00-05:00") });
  await page.goto("/athletics");
  await page.evaluate(async () => {
    const servicePath = "/src/features/athletics/services/workoutLogService.ts";
    const { saveLogBlock } = await import(/* @vite-ignore */ servicePath);
    await saveLogBlock({ name: "Layout check", startDate: "2026-11-01", endDate: "2026-11-30", routines: [{
      id: "dense", kind: "gym", name: "Lower A", focus: "", exercises: [
        "Pogo Circuit", "Banded walks", "Elevated lunge hold", "Back Squat", "Bulgarian Split Squat",
        "Single-Leg Hamstring Curl", "Standing Calf Raise", "Back Extensions", "Adductors",
      ].map((name, i) => ({ id: `move-${i}`, name, tracking: i < 3 ? "completion" : "load-reps",
        logMode: i === 2 ? "timed" : undefined, prescribedSets: 1, targetLabel: "", category: "hypertrophy", perSide: i === 2 })),
    }] });
  });
  const rows = page.getByRole("form", { name: "Log Lower A" }).getByRole("region");
  await expect(rows).toHaveCount(9);
  for (const viewport of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
    await page.setViewportSize(viewport);
    await expect(rows.last()).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
  }
});

test("seven days stay visible on a small phone in portrait and landscape", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/athletics");
  const week = page.getByLabel("Sunday through Saturday");
  await expect(week.getByRole("group")).toHaveCount(7);
  for (const viewport of [{ width: 375, height: 812 }, { width: 812, height: 375 }]) {
    await page.setViewportSize(viewport);
    const saturday = await week.getByRole("group").last().boundingBox();
    expect(saturday!.x + saturday!.width).toBeLessThanOrEqual(viewport.width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
  }
});

test("choose an overlapping block, drag a workout, and correct it across weeks by date", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-11-18T12:00:00-05:00") });
  await page.goto("/athletics");
  await page.evaluate(async () => {
    const path = "/src/features/athletics/services/workoutLogService.ts";
    const { saveLogBlock } = await import(/* @vite-ignore */ path);
    for (const [block, routine] of [["Strength block", "Upper A"], ["Speed block", "Quick feet"]]) {
      await saveLogBlock({ name: block, startDate: "2026-11-01", endDate: "2026-11-30",
        routines: [{ id: routine, kind: "gym", name: routine, focus: "", exercises: [] }] });
    }
  });
  const picker = page.getByRole("combobox", { name: "Training block" });
  await picker.selectOption({ label: "Strength block · 2026-11-01" });
  await expect(page.getByRole("form", { name: "Log Upper A" })).toBeVisible();
  await page.getByLabel("Workout date", { exact: true }).fill("2026-11-17");
  await page.getByRole("button", { name: "Save workout" }).click();
  const original = page.getByRole("button", { name: "Upper A on 2026-11-17" });
  await expect(original).toBeVisible();
  await original.dragTo(page.getByRole("group", { name: /Monday, November 16/ }));
  await expect(page.getByRole("button", { name: "Upper A on 2026-11-16" })).toBeVisible();
  await expect(original).toHaveCount(0);

  await page.setViewportSize({ width: 375, height: 812 });
  const details = page.getByRole("region", { name: "Workout details" });
  await details.getByRole("button", { name: "Change date" }).click();
  await details.getByLabel("Actual workout date").fill("2026-11-11");
  await details.getByRole("button", { name: "Save date" }).click();
  const moved = page.getByRole("button", { name: "Upper A on 2026-11-11" });
  await expect(moved).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Previous workout week" }).click();
  await expect(moved).toBeVisible();
  const xp = await page.evaluate(async () => {
    const path = "/src/database/db.ts";
    const { db } = await import(/* @vite-ignore */ path);
    return db.xpEvents.toArray();
  });
  expect(xp).toMatchObject([{ amount: 20, date: "2026-11-11", pillar: "athletics" }]);
});

test("old block-generated tasks stay off Home and Planner while manual Athletics tasks remain", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-11-18T12:00:00-05:00") });
  await page.goto("/");
  await page.evaluate(async () => {
    const path = "/src/features/activities/services/activityService.ts";
    const { createPlannedActivity } = await import(/* @vite-ignore */ path);
    await createPlannedActivity({ title: "Old block today", scheduledDate: "2026-11-18", pillar: "athletics", activityKind: "athletics-plan-session:1234" });
    await createPlannedActivity({ title: "Old block overdue", scheduledDate: "2026-11-17", pillar: "athletics", activityKind: "athletics-plan-session:1235" });
    await createPlannedActivity({ title: "Manual gym task", scheduledDate: "2026-11-18", pillar: "athletics" });
  });
  await expect(page.getByRole("button", { name: "Complete Manual gym task", exact: true })).toBeVisible();
  await expect(page.getByText(/^Old block/)).toHaveCount(0);
  await page.goto("/planner");
  await expect(page.getByText("Manual gym task", { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/^Old block/)).toHaveCount(0);
});
