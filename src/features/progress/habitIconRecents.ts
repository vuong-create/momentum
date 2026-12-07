const key = "momentum.habit-icons.recent.v1";

export function recentHabitIcons(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string").slice(0, 8) : [];
  } catch { return []; }
}

export function rememberHabitIcon(id: string) {
  try { localStorage.setItem(key, JSON.stringify([id, ...recentHabitIcons().filter(item => item !== id)].slice(0, 8))); }
  catch { /* The saved habit is independent of recents. */ }
}
