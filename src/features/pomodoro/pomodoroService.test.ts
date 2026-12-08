import "fake-indexeddb/auto";
import { beforeEach, expect, it } from "vitest";
import { db } from "../../database/db";
import { createMomentumBackup, restoreMomentumBackup } from "../settings/services/backupService";
import { changePomodoro, readOpenPomodoro, remainingTime, startPomodoro } from "./pomodoroService";

beforeEach(async () => { await db.pomodoroSessions.clear(); });

it("uses a deadline, excludes paused time, and settles an expired session only once", async () => {
  const id = await startPomodoro("focus", 1, 1_000);
  await expect(startPomodoro("short-break", 1, 1_000)).rejects.toThrow("existing timer");
  expect(remainingTime((await readOpenPomodoro())!, 16_000)).toBe(45_000);
  await changePomodoro(id, "pause", 16_000);
  expect(remainingTime((await readOpenPomodoro())!, 90_000)).toBe(45_000);
  await changePomodoro(id, "resume", 90_000);
  expect(remainingTime((await readOpenPomodoro())!, 100_000)).toBe(35_000);
  await expect(changePomodoro(id, "complete", 134_999)).resolves.toBe(false);
  expect(await Promise.all([changePomodoro(id, "complete", 200_000), changePomodoro(id, "complete", 200_000)])).toEqual([true, false]);
  expect(await readOpenPomodoro()).toBeUndefined();
  expect(await db.pomodoroSessions.get(id)).toMatchObject({ status: "completed", remainingMs: 0, endedAt: 135_000 });
});

it("saves ended sessions, includes them in backup, and can restore a v36 backup", async () => {
  const legacy = await createMomentumBackup();
  legacy.manifest.schemaVersion = 36;
  delete legacy.data.pomodoroSessions;
  delete legacy.manifest.tableCounts.pomodoroSessions;
  await restoreMomentumBackup(legacy);
  const id = await startPomodoro("long-break", 15, 1000);
  await changePomodoro(id, "end", 31_000);
  const backup = await createMomentumBackup();
  await db.pomodoroSessions.clear();
  await restoreMomentumBackup(backup);
  expect(await db.pomodoroSessions.get(id)).toMatchObject({ status: "ended", remainingMs: 870_000 });
  expect(await readOpenPomodoro()).toBeUndefined();
});
