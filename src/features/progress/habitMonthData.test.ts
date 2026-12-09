import { expect, it } from "vitest";
import type { HabitView } from "./habitAtlas";
import { buildMonthlyHabitReview, shiftHabitMonth } from "./habitMonthData";

it("shows calendar weeks and keeps missed, off, open and future days separate", () => {
  const lift: HabitView = {
    habit: { id: 1, title: "Lift", category: "Fitness", pillar: "athletics", periods: [{ from: "2026-11-02", weekdays: [1, 3] }] },
    rules: new Map(), entries: new Map([["2026-11-02", { option: "Upper A" }], ["2026-11-18", {}]]),
  };
  const review = buildMonthlyHabitReview([lift], "2026-11", "2026-11-11");
  expect(review.weeks.map(week => week.days.length)).toEqual([7, 7, 7, 7, 2]);
  expect(review.rows[0].cells.map(cell => cell.state).slice(0, 12)).toEqual([
    "off", "done", "off", "missed", "off", "off", "off", "off", "missed", "off", "open", "future",
  ]);
  expect(review.rows[0].cells[1].option).toBe("Upper A");
  expect(review.daily.map(day => day.count).slice(0, 12)).toEqual([null, 1, null, 0, null, null, null, null, 0, null, 0, null]);
  expect(review.totals).toEqual({ logged: 1, due: 3, onSchedule: 1, rate: 33 });
});

it("supports leap months, year boundaries and empty historical months", () => {
  expect(shiftHabitMonth("2026-01", -1)).toBe("2025-12");
  expect(shiftHabitMonth("2026-12", 1)).toBe("2027-01");
  const review = buildMonthlyHabitReview([], "2024-02", "2026-11-11");
  expect(review.daily).toHaveLength(29);
  expect(review.rows).toHaveLength(0);
  expect(review.daily.at(-1)).toEqual({ day: "2024-02-29", count: null });
  expect(review.totals.rate).toBeNull();
});
