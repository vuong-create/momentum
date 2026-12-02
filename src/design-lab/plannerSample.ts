import type { NavigationIconName } from '../components/NavigationIcon';

// Deliberately independent of application services and persistent storage.
export const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const samplePillars: { id: NavigationIconName; name: string; color: string }[] = [
  { id: 'journal', name: 'Library', color: '#e2d6bd' },
  { id: 'chinese', name: 'Chinese', color: '#e9949e' },
  { id: 'athletics', name: 'Athletics', color: '#9ebfff' },
  { id: 'cooking', name: 'Cooking', color: '#b9c9a0' },
  { id: 'finance', name: 'Finance', color: '#96cdb4' },
];
export type SampleHabit = { id: string; title: string; pillar: NavigationIconName; days: number[]; target: number; start: string };
export type SampleTask = { id: string; title: string; pillar: NavigationIconName; date: string; habitId?: string; source: string };
export function dateKey(date: Date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
export function shift(day: string, amount: number) { const date = new Date(`${day}T12:00:00`); date.setDate(date.getDate() + amount); return dateKey(date); }
export function weekStart(day: string) { return shift(day, -new Date(`${day}T12:00:00`).getDay()); }
export function dateLabel(day: string, options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }) { return new Date(`${day}T12:00:00`).toLocaleDateString('en-US', options); }
export function makeHabits(today: string): SampleHabit[] {
  const start = shift(weekStart(today), -175);
  return [
    { id: 'reading', title: 'Read 10 pages', pillar: 'journal', days: [0, 1, 2, 3, 4, 5, 6], target: 0, start },
    { id: 'chinese', title: 'Chinese vocabulary', pillar: 'chinese', days: [1, 2, 3, 4, 5], target: 0, start },
    { id: 'walk', title: 'Go for a walk', pillar: 'athletics', days: [], target: 3, start },
    { id: 'dinner', title: 'Plan the week’s meals', pillar: 'cooking', days: [0], target: 0, start },
  ];
}
export function scheduled(habit: SampleHabit, date: string) { return date >= habit.start && habit.days.includes(new Date(`${date}T12:00:00`).getDay()); }
export function habitTask(habit: SampleHabit, date: string): SampleTask { return { id: `${habit.id}:${date}`, title: habit.title, pillar: habit.pillar, date, habitId: habit.id, source: 'Habit' }; }
export function makeHistory(habits: SampleHabit[], today: string): Record<string, boolean> {
  const result: Record<string, boolean> = {};
  for (let n = 1; n <= 175; n++) {
    const day = shift(today, -n);
    habits.forEach((habit, index) => {
      const due = scheduled(habit, day) || (habit.target > 0 && [1, 3, 5].includes(new Date(`${day}T12:00:00`).getDay()));
      if (due && (n + index * 3) % 9 !== 0 && (n * 2 + index) % 13 !== 0) result[`${habit.id}:${day}`] = true;
    });
  }
  return result;
}
export function makeTasks(today: string): SampleTask[] {
  const week = weekStart(today);
  return [
    { id: 'gym', title: 'Upper A · Chest & back', pillar: 'athletics', date: shift(week, 1), source: 'Training block' },
    { id: 'coach', title: '17E coaching', pillar: 'athletics', date: shift(week, 2), source: 'Task' },
    { id: 'budget', title: 'Review November budget', pillar: 'finance', date: shift(week, 3), source: 'Task' },
    { id: 'lower', title: 'Lower A', pillar: 'athletics', date: shift(week, 4), source: 'Training block' },
    { id: 'cook', title: 'Ground beef pasta', pillar: 'cooking', date: shift(week, 5), source: 'Meal' },
    { id: 'reflect', title: 'Weekly reflection', pillar: 'journal', date: shift(week, 6), source: 'Task' },
  ];
}
