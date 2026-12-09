import { db, type Habit, type Pillar, type PlannedActivity, type RecurrenceRule } from "../../database/db";
import { matchesRule } from "../activities/services/recurrenceService";
import { isValidDateKey } from "../settings/services/backupRecordValidation";
import { getAppSettings, updateAppSettings } from "../settings/services/settingsService";
import { recordXPEvent, XP_PILLARS } from "../xp/XPService";
import { HABIT_CHECK_IN_XP } from "../xp/habitXP";
import { completionDay, offset, periodOn, todayKey } from "./habitService";

export const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const allWeekdays = [0, 1, 2, 3, 4, 5, 6];
const weekday = (day: string) => new Date(day + "T12:00:00").getDay();
export type CheckIn = NonNullable<NonNullable<Habit["checkIns"]>[string]>;
export type HabitView = { habit: Habit; rules: Map<number, RecurrenceRule>; entries: Map<string, CheckIn> };

const categoryKey = (category: string) => category.trim().toLowerCase();

export async function readHabitCategoryPillars() {
  const settings = await getAppSettings();
  return new Map(settings.habitCategoryPillars?.map(({ category, pillar }) => [categoryKey(category), pillar]));
}

export function pillarForHabitCategory(assignments: ReadonlyMap<string, Pillar> | undefined, category?: string) {
  return category ? assignments?.get(categoryKey(category)) : undefined;
}

export async function setHabitCategoryPillar(category: string, pillar: Pillar | null) {
  const key = categoryKey(category);
  if (!key || (pillar !== null && !XP_PILLARS.includes(pillar))) throw new Error("Choose a valid habit category and pillar.");
  await db.transaction("rw", db.appSettings, async () => {
    const settings = await getAppSettings();
    const assignments = (settings.habitCategoryPillars ?? []).filter(item => categoryKey(item.category) !== key);
    if (pillar) assignments.push({ category: category.trim(), pillar });
    await updateAppSettings({ habitCategoryPillars: assignments });
  });
}

export function buildHabitViews(habits: Habit[], rules: RecurrenceRule[], activities: PlannedActivity[]): HabitView[] {
  const ruleMap = new Map(rules.flatMap(rule => rule.id === undefined ? [] : [[rule.id, rule] as const]));
  const history = new Map<number, Map<string, CheckIn>>();
  for (const activity of activities) {
    if (!activity.habitId) continue;
    const day = completionDay(activity);
    if (!day) continue;
    const entries = history.get(activity.habitId) ?? new Map<string, CheckIn>();
    entries.set(day, {});
    history.set(activity.habitId, entries);
  }
  return habits.map(habit => {
    const entries = history.get(habit.id!) ?? new Map<string, CheckIn>();
    for (const [day, entry] of Object.entries(habit.checkIns ?? {})) {
      if (entry) entries.set(day, entry);
      else entries.delete(day);
    }
    return { habit, rules: ruleMap, entries };
  });
}

export async function readHabitViews() {
  return db.transaction("r", [db.habits, db.recurrenceRules, db.plannedActivities], async () => {
    const [habits, rules, activities] = await Promise.all([
      db.habits.toArray(), db.recurrenceRules.toArray(), db.plannedActivities.filter(task => !!task.habitId && task.completed).toArray(),
    ]);
    return buildHabitViews(habits, rules, activities);
  });
}

export function habitDay(view: HabitView, day: string): "due" | "optional" | "off" {
  if (view.habit.archivedOn && day > view.habit.archivedOn) return "off";
  const p = periodOn(view.habit, day);
  if (!p) return "off";
  if (p.weekdays) return p.weekdays.includes(weekday(day)) ? "due" : "off";
  if (p.target) return "optional"; // Legacy flexible habits have no target in the new UI.
  const rule = p.ruleId === undefined ? undefined : view.rules.get(p.ruleId);
  return rule && matchesRule(rule, day) ? "due" : "off";
}

export function canLogHabit(view: HabitView, day: string) {
  return view.entries.has(day) || habitDay(view, day) !== "off";
}

export function streakFor(view: HabitView, today: string) {
  let current = 0, best = 0, pending = false;
  const days = [...view.entries.keys()].filter(day => day <= today);
  const first = view.habit.periods[0]?.from ?? today;
  for (let day = first; day <= today; day = offset(day, 1)) {
    if (habitDay(view, day) !== "due") continue;
    if (view.entries.has(day)) best = Math.max(best, ++current);
    else if (day === today) pending = true;
    else current = 0;
  }
  return { current, best, total: days.length, pending };
}

export const milestones = [
  { id: "first", title: "First Check-In", earned: (s: ReturnType<typeof streakFor>) => s.total >= 1 },
  { id: "seven", title: "7 in a Row", earned: (s: ReturnType<typeof streakFor>) => s.best >= 7 },
  { id: "thirty", title: "30 in a Row", earned: (s: ReturnType<typeof streakFor>) => s.best >= 30 },
  { id: "hundred", title: "100 Check-Ins", earned: (s: ReturnType<typeof streakFor>) => s.total >= 100 },
];

export async function saveAtlasHabit(input: {
  title: string; category: string; icon?: string | null; options: string[]; weekdays: number[]; start: string; keepSchedule?: boolean;
}, id?: number) {
  const title = input.title.trim();
  const category = input.category.trim();
  const options = [...new Map(input.options.map(option => option.trim()).filter(Boolean)
    .map(option => [option.toLocaleLowerCase(), option])).values()];
  const days = [...new Set(input.weekdays)].sort();
  if (!title || !isValidDateKey(input.start)) throw new Error("Enter a name and a valid start date.");
  if ((!days.length && !input.keepSchedule) || days.some(day => !Number.isInteger(day) || day < 0 || day > 6)) throw new Error("Pick at least one scheduled day.");
  if (options.length > 8 || options.some(option => option.length > 30)) throw new Error("Use up to eight options, with 30 characters each.");
  return db.transaction("rw", db.habits, async () => {
    const habit = id === undefined ? undefined : await db.habits.get(id);
    if (id !== undefined && !habit) throw new Error("Habit not found.");
    if (habit?.archivedOn) throw new Error("Restore this habit before editing it.");
    const previous = habit?.periods.at(-1);
    const start = previous ? [todayKey(), previous.from].sort().at(-1)! : input.start;
    const unchanged = previous?.weekdays?.join() === days.join();
    const periods = habit && (unchanged || input.keepSchedule) ? habit.periods : [
      ...(habit?.periods.filter(p => p.from < start) ?? []), { from: start, weekdays: days },
    ];
    const fields = { title, category, options, periods, ...(input.icon !== undefined && { icon: input.icon ?? undefined }) };
    if (id !== undefined) {
      await db.habits.update(id, fields);
      return id;
    }
    return db.habits.add({ ...fields, pillar: "core" });
  });
}

export async function setHabitCheckIn(id: number, day: string, entry: CheckIn | null) {
  return (await writeHabitCheckIn(id, day, entry, "manual")) ?? [];
}

export async function completeLiftHabitForWorkout(day: string) {
  const matches = await db.habits.filter(habit => !habit.archivedOn && habit.title.trim().toLowerCase() === "lift").toArray();
  if (matches.length !== 1 || matches[0].id === undefined) return false;
  const period = periodOn(matches[0], day);
  if (!period || period.weekdays?.length === 0) return false;
  return (await writeHabitCheckIn(matches[0].id, day, {}, "workout")) !== null;
}

async function writeHabitCheckIn(id: number, day: string, entry: CheckIn | null, source: "manual" | "workout") {
  const today = todayKey();
  if (!isValidDateKey(day) || day > today) throw new Error("Choose today or an earlier day.");
  return db.transaction("rw", [db.habits, db.recurrenceRules, db.plannedActivities, db.appSettings, db.xpEvents], async () => {
    const habit = await db.habits.get(id);
    if (!habit) throw new Error("Habit not found.");
    const rules = await db.recurrenceRules.filter(rule => rule.habitId === id).toArray();
    const tasks = await db.plannedActivities.filter(task => task.habitId === id && task.completed).toArray();
    const [view] = buildHabitViews([habit], rules, tasks);
    if (source === "manual" && !canLogHabit(view, day)) throw new Error("This habit wasn't scheduled on that date.");
    if (entry?.option && !habit.options?.includes(entry.option)) throw new Error("That option is no longer available.");
    const existing = view.entries.get(day);
    // A workout can log an off-schedule Lift day but must not overwrite a manual choice.
    if (source === "workout" && existing) return null;
    if (entry ? existing && existing.option === entry.option : !existing) return [];
    const dedupeKey = `habit-check-in:${id}:${day}`;
    const award = await db.xpEvents.where("dedupeKey").equals(dedupeKey).first();
    if (!entry && award?.id && !award.voidedAt) {
      await db.xpEvents.update(award.id, { voidedAt: new Date().toISOString() });
    } else if (entry && !existing) {
      if (award?.id && award.voidedAt) {
        // Restoring a check-in restores its original award, even after a category or rate change.
        await db.xpEvents.update(award.id, { voidedAt: undefined });
      } else if (!award && !tasks.some(task => completionDay(task) === day)) {
        const pillar = pillarForHabitCategory(await readHabitCategoryPillars(), habit.category);
        if (pillar && HABIT_CHECK_IN_XP > 0) await recordXPEvent({
          amount: HABIT_CHECK_IN_XP, source: "habit", scope: "pillar", actionType: "habit-check-in",
          sourceType: "habit", sourceId: String(id), description: habit.title, pillar, dedupeKey, date: day,
        });
      }
    }
    const before = streakFor(view, today);
    if (entry) view.entries.set(day, entry);
    else view.entries.delete(day);
    const after = streakFor(view, today);
    const announced = new Set(habit.announcedMilestones ?? []);
    const unlocked = milestones.filter(mark => !announced.has(mark.id) && !mark.earned(before) && mark.earned(after));
    unlocked.forEach(mark => announced.add(mark.id));
    await db.habits.update(id, { checkIns: { ...habit.checkIns, [day]: entry }, announcedMilestones: [...announced] });
    return unlocked.map(mark => mark.title);
  });
}

export async function setHabitArchived(id: number, archived: boolean) {
  await db.transaction("rw", db.habits, async () => {
    const habit = await db.habits.get(id);
    if (!habit) return;
    const today = todayKey();
    const periods = [...habit.periods];
    if (!archived && habit.archivedOn) {
      const pausedFrom = offset(habit.archivedOn, 1);
      const previous = periodOn(habit, today);
      if (previous && pausedFrom < today) {
        const future = periods.filter(period => period.from > today);
        periods.splice(0, periods.length, ...periods.filter(period => period.from < pausedFrom),
          { from: pausedFrom, weekdays: [] }, { ...previous, from: today }, ...future);
      }
    }
    await db.habits.update(id, { archivedOn: archived ? today : undefined, periods });
  });
}

export async function deleteAtlasHabit(id: number) {
  await db.transaction("rw", [db.habits, db.recurrenceRules, db.plannedActivities], async () => {
    // Keep legacy activity/event referents intact without exposing them as ordinary tasks.
    const now = new Date().toISOString();
    await db.plannedActivities.filter(task => task.habitId === id).modify({ habitId: undefined, deletedAt: now });
    await db.recurrenceRules.filter(rule => rule.habitId === id).modify({ habitId: undefined, active: false });
    await db.habits.delete(id);
  });
}
