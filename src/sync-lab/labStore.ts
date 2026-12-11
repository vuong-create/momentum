import Dexie, { type Table } from "dexie";
import dexieCloud from "dexie-cloud-addon";

export type SampleKind = "trainingBlock" | "workout" | "task" | "habit" | "transaction";
type SampleFields = { id: string; day: string; title: string; createdAt: string };
export type SampleRecord = SampleFields & (
  | { kind: "trainingBlock"; routine: string }
  | { kind: "workout"; blockId: string; weight: number; reps: number }
  | { kind: "task"; completed: boolean }
  | { kind: "habit"; completed: true }
  | { kind: "transaction"; amountCents: number; currency: "USD" }
);

export const sampleLabels: Record<SampleKind, string> = {
  trainingBlock: "Training block", workout: "Workout", task: "Task", habit: "Habit check-in", transaction: "Transaction",
};

export const labName = "MomentumSampleSyncLabV1";
const trainingBlockId = "#sample-training-block";

export function readLabEndpoint(raw?: string) {
  const value = raw?.trim();
  if (!value) return undefined;
  if (!/^https:\/\/[a-z0-9-]+\.dexie\.cloud\/?$/i.test(value)) throw new Error("Use the HTTPS database URL from Dexie Cloud Manager.");
  return new URL(value).origin;
}

export function createLabStore(databaseUrl?: string) {
  const endpoint = readLabEndpoint(databaseUrl);
  // Do not register the add-on on the real Momentum database, or migrate between lab modes.
  const db = new Dexie(`${labName}-${endpoint ? new URL(endpoint).hostname : "local"}`, {
    addons: endpoint ? [dexieCloud] : [],
  });
  db.version(1).stores({ sampleRecords: "id, kind, createdAt" });
  if (endpoint) db.cloud.configure({ databaseUrl: endpoint, socialAuth: false, tryUseServiceWorker: false });
  return { db, cloud: endpoint ? db.cloud : undefined, records: db.table("sampleRecords") as Table<SampleRecord, string> };
}

export type LabStore = ReturnType<typeof createLabStore>;

export async function setSampleTaskCompleted(store: LabStore, task: Extract<SampleRecord, { kind: "task" }>, completed: boolean) {
  const tasks = store.db.table<typeof task, string>("sampleRecords");
  if (!await tasks.update(task.id, { completed })) throw new Error("This sample task was removed.");
}

function dayKey(now: Date) {
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export async function addSample(store: LabStore, kind: SampleKind, now = new Date()) {
  if (store.cloud && !store.cloud.currentUser.value.isLoggedIn) throw new Error("Sign in before adding samples.");
  const day = dayKey(now);
  const createdAt = now.toISOString();
  // Private singleton keys let two devices check off the same sample habit without two rows.
  const id = kind === "habit" ? `#sample-lift-${day}` : kind === "trainingBlock" ? trainingBlockId : crypto.randomUUID();
  const base = { id, day, createdAt };
  switch (kind) {
    case "trainingBlock": await store.records.put({ ...base, kind, title: "Sample strength block", routine: "Upper A" }); break;
    case "workout":
      await store.db.transaction("rw", store.records, async () => {
        if (!await store.records.get(trainingBlockId)) throw new Error("Add the sample training block first.");
        await store.records.add({ ...base, kind, title: "Sample bench press", blockId: trainingBlockId, weight: 75, reps: 8 });
      });
      break;
    case "task": await store.records.add({ ...base, kind, title: "Sample to-do", completed: false }); break;
    case "habit": await store.records.put({ ...base, kind, title: "Sample Lift", completed: true }); break;
    case "transaction": await store.records.add({ ...base, kind, title: "Sample groceries", amountCents: 1234, currency: "USD" }); break;
  }
}

export function describeSample(record: SampleRecord) {
  switch (record.kind) {
    case "trainingBlock": return record.routine;
    case "workout": return `${record.weight} lb × ${record.reps} reps`;
    case "task": return record.completed ? "Complete" : "Open";
    case "habit": return "Complete";
    case "transaction": return new Intl.NumberFormat("en-US", { style: "currency", currency: record.currency }).format(record.amountCents / 100);
  }
}
