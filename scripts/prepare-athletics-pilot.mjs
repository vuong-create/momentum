import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const object = value => value && typeof value === "object" && !Array.isArray(value);
const id = (prefix, key) => {
  if (!Number.isSafeInteger(key) || key < 1) throw new Error(`Invalid source ${prefix} ID.`);
  return `athletics-pilot-${prefix}-${key}`;
};
function name(value) {
  if (typeof value !== "string" || !value.trim()) throw new Error("An Athletics record has a missing name.");
  return value;
}
function date(value) {
  const parsed = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && new Date(value + "T00:00:00Z");
  if (!parsed || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) throw new Error("An Athletics record has an invalid date.");
  return value;
}
function array(value, label) {
  if (!Array.isArray(value) || !value.every(object)) throw new Error(`Missing or invalid ${label} in the backup.`);
  return value;
}
const notes = value => typeof value === "string" && value ? { notes: value } : {};
const mode = value => ["timed", "load-reps", "check-off"].includes(value) ? { logMode: value } : {};

export function prepareAthleticsPilot(backup) {
  if (!object(backup) || backup.format !== "momentum-backup" || backup.backupVersion !== 1 || !object(backup.data)) {
    throw new Error("Choose a Momentum JSON backup exported from Settings.");
  }
  const { data } = backup;
  const templates = new Map(array(data.athleticsBlockTemplates, "block templates").filter(t => !t.deletedAt).map(t => [t.id, t]));
  const blocks = array(data.athleticsTrainingBlocks, "training blocks").filter(b => !b.deletedAt).map(b => {
    const template = templates.get(b.templateId);
    const sourceRoutines = template ? [...(template.activityLibrary ?? []), ...(template.days ?? []).flatMap(day => day.activities ?? [])] : [];
    const routines = [...new Map(array(sourceRoutines, "workout routines").filter(r => r.kind !== "recovery").map(r => [r.id, r])).values()].map(r => ({
      id: name(r.id), name: name(r.name), kind: ["gym", "volleyball", "custom"].includes(r.kind) ? r.kind : "gym",
      exercises: array(r.exercises, "routine exercises").map(e => ({ id: name(e.id), name: name(e.name), ...mode(e.logMode),
        tracking: e.tracking === "completion" ? "completion" : "load-reps", perSide: e.perSide === true,
        ...(typeof e.targetLabel === "string" && { targetLabel: e.targetLabel }),
        ...(Number.isSafeInteger(e.prescribedSets) && { prescribedSets: e.prescribedSets }),
      })),
    }));
    const startDate = date(b.startDate), endDate = date(b.endDate);
    if (endDate < startDate) throw new Error("A training block ends before it starts.");
    return { id: id("block", b.id), name: name(b.name), startDate, endDate, routines };
  });
  const blockIds = new Set(blocks.map(block => block.id));
  const workouts = array(data.athleticsWorkouts, "workout history").filter(w => !w.deletedAt && w.status === "completed").map(w => {
    const candidate = w.trainingBlockId === undefined ? undefined : id("block", w.trainingBlockId);
    return { id: id("workout", w.id), name: name(w.name), date: date(w.date), kind: w.kind === "volleyball" ? "volleyball" : "gym",
      ...(blockIds.has(candidate) && { blockId: candidate }),
      ...(typeof w.routineId === "string" && { routineId: w.routineId }), ...notes(w.notes),
      exercises: array(w.exercises, "logged exercises").map(e => ({ id: name(e.id), name: name(e.name), ...mode(e.logMode), ...notes(e.notes),
        sets: array(e.sets, "exercise sets").filter(s => s.completed).map(s => {
          if (!Number.isFinite(s.weight) || s.weight < 0 || !Number.isSafeInteger(s.reps) || s.reps < 0) throw new Error("A completed set contains invalid weight or reps.");
          return { weight: s.weight, reps: s.reps,
            ...(Number.isSafeInteger(s.durationSeconds) && s.durationSeconds > 0 && { durationSeconds: s.durationSeconds }),
            ...(["left", "right"].includes(s.side) && { side: s.side }),
          };
        }),
      })),
    };
  });
  if (blockIds.size !== blocks.length || new Set(workouts.map(workout => workout.id)).size !== workouts.length) throw new Error("The backup contains duplicate Athletics IDs.");
  return { format: "momentum-athletics-pilot", version: 1, blocks, workouts };
}

async function main([source, output]) {
  if (!source) throw new Error("Usage: node scripts/prepare-athletics-pilot.mjs <backup.json> [new-pilot-copy.json]");
  const pilot = prepareAthleticsPilot(JSON.parse(await readFile(source, "utf8")));
  const serialized = JSON.stringify(pilot);
  if (output) await writeFile(output, serialized + "\n", { flag: "wx", mode: 0o600 });
  console.log(`${pilot.blocks.length} blocks, ${pilot.workouts.length} completed workouts, ${Buffer.byteLength(serialized)} bytes of Athletics-only JSON.`);
  console.log(output ? "Local pilot copy created. Nothing was uploaded." : "Dry run only. No file written or uploaded.");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { await main(process.argv.slice(2)); }
  catch (cause) { console.error(cause instanceof Error ? cause.message : "Could not prepare the Athletics pilot copy."); process.exitCode = 1; }
}
