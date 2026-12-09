import { habitTotals } from "./habitAnalytics";
import { habitDay, type HabitView } from "./habitAtlas";
import { sunday } from "./habitService";

type MonthCellState = ReturnType<typeof habitDay> | "done" | "missed" | "open" | "future";

export function shiftHabitMonth(month: string, delta: number) {
  const [year, index] = month.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, index - 1 + delta, 1, 12));
  return shifted.toISOString().slice(0, 7);
}

export function buildMonthlyHabitReview(views: HabitView[], month: string, today: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  const length = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const days = Array.from({ length }, (_, index) => `${month}-${String(index + 1).padStart(2, "0")}`);
  const elapsedDays = days.filter(day => day <= today);
  const weeks: Array<{ start: string; days: string[] }> = [];
  for (const day of days) {
    const start = sunday(day);
    const last = weeks.at(-1);
    if (last?.start === start) last.days.push(day);
    else weeks.push({ start, days: [day] });
  }

  const rows = views.map(view => {
    const cells = days.map(day => {
      const entry = day <= today ? view.entries.get(day) : undefined;
      const schedule = habitDay(view, day);
      const state: Exclude<MonthCellState, "due"> = day > today ? "future" : entry ? "done" : schedule === "due"
        ? day === today ? "open" : "missed" : schedule;
      return { day, state, option: entry?.option };
    });
    return { habit: view.habit, cells, ...habitTotals([view], elapsedDays, today) };
  }).filter(row => row.cells.some(cell => cell.state !== "off" && cell.state !== "future"))
    .sort((a, b) => (a.habit.category ?? "").localeCompare(b.habit.category ?? "") || a.habit.title.localeCompare(b.habit.title));

  const daily = days.map((day, index) => {
    const available = rows.some(row => ["done", "missed", "open"].includes(row.cells[index].state));
    return {
      day,
      count: available ? rows.filter(row => row.cells[index].state === "done").length : null,
    };
  });
  return { weeks, rows, daily, totals: habitTotals(views, elapsedDays, today) };
}
