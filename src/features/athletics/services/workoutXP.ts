import type { AthleticsWorkout } from "../../../database/db";
import { recordXPEvent } from "../../xp/XPService";
import { getVolleyballDefinition } from "../athleticsCatalog";

const gymWorkoutXP = 20;

export function workoutCompletionReward(workout: Pick<AthleticsWorkout, "kind" | "volleyballType">) {
  const volleyballType = workout.kind === "volleyball" ? workout.volleyballType : undefined;
  return {
    amount: volleyballType ? getVolleyballDefinition(volleyballType).xp : gymWorkoutXP,
    actionType: volleyballType ? `volleyball-${volleyballType}` : "workout-completed",
  };
}

export const workoutCompletionXPKey = (id: number) => `athletics-workout:${id}:completion`;

export function recordWorkoutCompletionXP(workout: Pick<AthleticsWorkout, "name" | "kind" | "volleyballType"> & { id: number }, date?: string) {
  const { amount, actionType } = workoutCompletionReward(workout);
  return recordXPEvent({
    amount,
    baseXP: amount,
    source: `athletics-workout:${workout.id}`,
    scope: "pillar",
    pillar: "athletics",
    actionType,
    sourceType: "athletics-workout",
    sourceId: String(workout.id),
    description: workout.name,
    dedupeKey: workoutCompletionXPKey(workout.id),
    date,
  });
}
