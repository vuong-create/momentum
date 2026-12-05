import { habitDay, type HabitView } from "./habitAtlas";
import { offset, sunday } from "./habitService";

export const rangeEnding = (end: string, count: number) =>
  Array.from({ length: count }, (_, index) => offset(end, index - count + 1));

export function habitTotals(views: HabitView[], days: string[], today?: string) {
  let logged = 0, due = 0, onSchedule = 0;
  for (const day of days) for (const view of views) {
    const done = view.entries.has(day);
    if (done) logged++;
    if (habitDay(view, day) === "due" && (day !== today || done)) {
      due++;
      if (done) onSchedule++;
    }
  }
  return { logged, due, onSchedule, rate: due ? Math.round(100 * onSchedule / due) : null };
}

export function summarizeHabits(views: HabitView[], today: string, weeks: number) {
  const start = offset(sunday(today), -7 * (weeks - 1));
  const count = (Date.parse(today) - Date.parse(start)) / 86400000 + 1;
  const days = rangeEnding(today, count);
  const weekly = Array.from({ length: weeks }, (_, index) => {
    const date = offset(start, index * 7);
    return { date, ...habitTotals(views, days.slice(index * 7, index * 7 + 7), today) };
  });
  const weekdays = Array.from({ length: 7 }, (_, index) =>
    habitTotals(views, days.filter((_, day) => day % 7 === index), today));
  const previous = habitTotals(views, rangeEnding(offset(start, -1), count));
  const totals = habitTotals(views, days, today);
  const options = views.flatMap(view => {
    const counts = new Map<string, number>();
    for (const day of days) {
      const option = view.entries.get(day)?.option;
      if (option) counts.set(option, (counts.get(option) ?? 0) + 1);
    }
    return counts.size ? [{ habit: view.habit, options: [...counts].sort((a, b) => b[1] - a[1]) }] : [];
  });
  const pairs: { first: string; second: string; together: number; sample: number }[] = [];
  for (const [i, a] of views.entries()) {
    const aDays = days.filter(day => a.entries.has(day));
    if (aDays.length < 5) continue;
    for (const b of views.slice(i + 1)) {
      const bDays = days.filter(day => b.entries.has(day));
      if (bDays.length < 5) continue;
      const together = aDays.filter(day => b.entries.has(day)).length;
      if (together < 3) continue;
      const [first, second] = aDays.length <= bDays.length ? [a, b] : [b, a];
      pairs.push({ first: first.habit.title, second: second.habit.title, together, sample: Math.min(aDays.length, bDays.length) });
    }
  }
  return { totals, previous, weekly, weekdays, options, loggedHabits: views.filter(view => days.some(day => view.entries.has(day))).length,
    pairs: pairs.sort((a, b) => b.together - a.together || b.together / b.sample - a.together / a.sample).slice(0, 5) };
}
