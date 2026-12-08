import { db, type FocusPhase, type PomodoroSession } from "../../database/db";

export const pomodoroPhases: Record<FocusPhase, { label: string; minutes: number }> = {
  focus: { label: "Focus", minutes: 25 },
  "short-break": { label: "Short break", minutes: 5 },
  "long-break": { label: "Long break", minutes: 15 },
};

export function remainingTime(session: PomodoroSession, now: number) {
  const remaining = session.status === "running" && session.deadline !== undefined ? session.deadline - now : session.remainingMs;
  return Math.max(0, Math.min(remaining, session.durationMs));
}

export function clockLabel(ms: number) {
  const seconds = Math.ceil(ms / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export const readOpenPomodoro = () => db.pomodoroSessions.where("status").anyOf(["running", "paused"]).first();

export async function startPomodoro(phase: FocusPhase, minutes: number, now = Date.now()) {
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 120) throw new Error("Enter a whole number from 1 to 120 minutes.");
  if (!Object.hasOwn(pomodoroPhases, phase)) throw new Error("Choose a timer mode.");
  return db.transaction("rw", db.pomodoroSessions, async () => {
    if (await readOpenPomodoro()) throw new Error("End or resume your existing timer first.");
    const durationMs = minutes * 60_000;
    return db.pomodoroSessions.add({ phase, status: "running", durationMs, remainingMs: durationMs, startedAt: now, deadline: now + durationMs });
  });
}

export async function changePomodoro(id: number, action: "pause" | "resume" | "end" | "complete", now = Date.now()) {
  return db.transaction("rw", db.pomodoroSessions, async () => {
    const session = await db.pomodoroSessions.get(id);
    if (!session || session.status === "completed" || session.status === "ended") return false;
    const remainingMs = remainingTime(session, now);
    if (session.status === "running" && session.deadline !== undefined && remainingMs === 0) {
      await db.pomodoroSessions.update(id, { status: "completed", remainingMs: 0, deadline: undefined, endedAt: session.deadline });
      return true;
    }
    if (action === "pause" && session.status === "running") {
      await db.pomodoroSessions.update(id, { status: "paused", remainingMs, deadline: undefined });
    } else if (action === "resume" && session.status === "paused") {
      await db.pomodoroSessions.update(id, { status: "running", deadline: now + remainingMs });
    } else if (action === "end") {
      await db.pomodoroSessions.update(id, { status: "ended", remainingMs, deadline: undefined, endedAt: now });
    }
    return false;
  });
}
