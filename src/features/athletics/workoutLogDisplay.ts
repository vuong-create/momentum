import type { AthleticsSet } from "../../database/db";

export const dateLabel = (dateKey: string, options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" }) =>
  new Date(dateKey + "T12:00:00").toLocaleDateString(undefined, options);

export function offsetDate(date: string, days: number) {
  const value = new Date(date + "T12:00:00Z");
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function describeSet(set: AthleticsSet) {
  const side = set.side === "left" ? "L: " : set.side === "right" ? "R: " : "";
  if (set.durationSeconds !== undefined) return `${side}${set.durationSeconds}s`;
  if (!set.reps) return "Done";
  return `${side}${set.weight ? `${set.weight} × ` : ""}${set.reps}${set.weight ? "" : " reps"}`;
}
