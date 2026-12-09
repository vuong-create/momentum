import { test, expect } from "@playwright/test";

test("build a routine, log a workout on its actual date, and reuse a prior set after reload", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.clock.install({ time: new Date("2026-11-18T12:00:00-05:00") });
  await page.goto("/athletics");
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

  await page.getByLabel("Workout date").fill("2026-11-17");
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
  const lifetime = page.locator(".athletics-page-header").getByRole("status");
  await expect(lifetime).toHaveText("1 workout completed");
  const entry = page.getByRole("button", { name: "Upper A on 2026-11-17" });
  await expect(entry).toBeVisible();
  await expect(page.getByRole("region", { name: "Workout details" })).toContainText("75 × 6 / 65 × 8");
  await page.reload();
  await expect(lift.getByText("Last: 75 × 6 +1")).toBeVisible();
  await lift.getByRole("button", { name: "Details for Incline Chest Machine" }).click();
  await expect(lift.getByText("Go up next time", { exact: true }).filter({ visible: true })).toBeVisible();
  await lift.getByRole("button", { name: "Copy Incline Chest Machine 65 × 8" }).click();
  await expect(lift.getByLabel(/set 1 weight/)).toHaveValue("65");
  await expect(lift.getByLabel(/set 1 reps/)).toHaveValue("8");
  await expect(entry).toBeVisible();
  const counts = await page.evaluate(async () => {
    const file = "/src/database/db.ts";
    const { db } = await import(/* @vite-ignore */ file);
    return [await db.plannedActivities.count(), await db.xpEvents.count(), await db.athleticsWorkouts.count()];
  });
  expect(counts).toEqual([0, 0, 1]);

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
