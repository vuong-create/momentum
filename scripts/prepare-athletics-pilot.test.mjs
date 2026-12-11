import assert from "node:assert/strict";
import { it } from "node:test";
import { prepareAthleticsPilot } from "./prepare-athletics-pilot.mjs";

const sample = () => ({ format: "momentum-backup", backupVersion: 1, localPreferences: { private: true }, data: {
  financeTransactions: [{ merchant: "Private merchant" }], habits: [{ name: "Private habit" }], xpEvents: [{ id: 90 }],
  athleticsBlockTemplates: [{ id: 3, days: [], activityLibrary: [{ id: "upper", name: "Upper A", kind: "gym", exercises: [
    { id: "press", name: "Bench press", tracking: "load-reps", prescribedSets: 3 },
  ] }] }],
  athleticsTrainingBlocks: [{ id: 2, templateId: 3, name: "November block", startDate: "2026-11-01", endDate: "2026-11-30" }],
  athleticsWorkouts: [
    { id: 7, name: "Upper A", kind: "gym", status: "completed", date: "2026-11-03", trainingBlockId: 2, routineId: "upper", plannedActivityId: 14, xpEventId: 90,
      exercises: [{ id: "press", name: "Bench press", notes: "Warm up slower", sets: [{ completed: true, weight: 75, reps: 8 }, { completed: false, weight: 80, reps: 8 }] }] },
    { id: 8, status: "completed", deletedAt: "2026-11-04" }, { id: 9, status: "in-progress" },
  ],
} });

it("copies only Athletics and preserves stable block, routine, and workout links", () => {
  const backup = sample();
  const original = structuredClone(backup);
  const pilot = prepareAthleticsPilot(backup);
  assert.deepEqual(backup, original);
  assert.deepEqual(prepareAthleticsPilot(backup), pilot);
  assert.deepEqual(Object.keys(pilot), ["format", "version", "blocks", "workouts"]);
  assert.equal(pilot.blocks[0].routines[0].id, "upper");
  assert.equal(pilot.blocks[0].routines[0].exercises[0].name, "Bench press");
  assert.deepEqual(pilot.workouts, [{ id: "athletics-pilot-workout-7", name: "Upper A", kind: "gym", date: "2026-11-03",
    blockId: pilot.blocks[0].id, routineId: "upper", exercises: [{ id: "press", name: "Bench press", notes: "Warm up slower", sets: [{ weight: 75, reps: 8 }] }] }]);
});

it("refuses malformed backups and duplicate workout identities", () => {
  assert.throws(() => prepareAthleticsPilot({}), /Momentum JSON backup/);
  const backup = sample();
  backup.data.athleticsWorkouts.push({ ...backup.data.athleticsWorkouts[0] });
  assert.throws(() => prepareAthleticsPilot(backup), /duplicate Athletics IDs/);
});
