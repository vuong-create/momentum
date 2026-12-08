import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useNavigate } from "react-router-dom";

import type { Pillar, PlannedActivity } from "../../../database/db";
import { pillarThemes } from "../../../app/theme";
import useExperience from "../../../experience/useExperience";
import ActivityDetailsPanel from "../../activities/components/ActivityDetailsPanel";
import ActivityUndoToast from "../../activities/components/ActivityUndoToast";
import useActivityUndo from "../../activities/hooks/useActivityUndo";
import {
  movePlannedActivity,
  restorePlannedActivitySchedule,
  restoreSoftDeletedActivity,
  softDeletePlannedActivity,
  updateActivityDetails,
} from "../../activities/services/activityService";
import { resolveActivityScheduledDate } from "../../activities/services/activityLifecycle";
import { toDateKey } from "../../planner/services/plannerService";
import { HourglassIcon } from "../../pomodoro/PixelHourglass";
import PillarQuickSelect from "../../activities/components/PillarQuickSelect";
import CookingIdentityPicker from "../../cooking/components/CookingIdentityPicker";
import {
  getCookingTaskActivityKind,
  getCustomMealActivityKind,
  type CookingActivityIdentity,
  type CookingMealSlot,
} from "../../cooking/cookingCatalog";

import HomeTodoItem from "./HomeTodoItem";
import TaskBrainstormModal from "./TaskBrainstormModal";
import UnfinishedActivities from "./UnfinishedActivities";

type HomeTodoProps = {
  todayActivities: PlannedActivity[];
  overdueActivities: PlannedActivity[];

  onAdd: (input: { title: string; pillar?: Pillar; activityKind?: string }) => Promise<void>;

  onToggle: (
    activity: PlannedActivity, completedOn?: string
  ) => Promise<void>;
};

function sortIncomplete(
  activities: PlannedActivity[]
) {
  return activities
    .filter((activity) => !activity.completed)
    .sort((first, second) => {
      if (
        first.scheduledTime &&
        second.scheduledTime
      ) {
        return first.scheduledTime.localeCompare(
          second.scheduledTime
        );
      }

      if (first.scheduledTime) return -1;
      if (second.scheduledTime) return 1;

      const firstOrder = first.sortOrder ?? first.id ?? 0;
      const secondOrder = second.sortOrder ?? second.id ?? 0;

      return secondOrder - firstOrder;
    });
}

export default function HomeTodo({
  todayActivities,
  overdueActivities,
  onAdd,
  onToggle,
}: HomeTodoProps) {
  const navigate = useNavigate();
  const experience = useExperience();
  const activityUndo = useActivityUndo();
  const [newTask, setNewTask] = useState("");
  const [adding, setAdding] = useState(false);
  const [newTaskPillar, setNewTaskPillar] = useState<Pillar>("core");
  const [cookingIdentity, setCookingIdentity] = useState<Exclude<CookingActivityIdentity, "unclassified">>("meal");
  const [mealSlot, setMealSlot] = useState<CookingMealSlot>("dinner");
  const [showAddedFeedback, setShowAddedFeedback] = useState(false);
  const [brainstormOpen, setBrainstormOpen] = useState(false);
  const [selectedActivityId, setSelectedActivityId] = useState<
    number | null
  >(null);
  const addedFeedbackTimer = useRef<number | null>(null);
  const completionFeedbackTimer = useRef<number | null>(null);

  const [
    celebratingActivityId,
    setCelebratingActivityId,
  ] = useState<number | null>(null);

  const [
    showCompleted,
    setShowCompleted,
  ] = useState(false);

  const incompleteToday = useMemo(
    () => sortIncomplete(todayActivities),
    [todayActivities]
  );

  const completedToday = useMemo(
    () =>
      todayActivities.filter(
        (activity) => activity.completed
      ),
    [todayActivities]
  );

  const allTodayComplete =
    todayActivities.length > 0 &&
    incompleteToday.length === 0;
  const todayKey = toDateKey(experience.now);
  const closeActivityDetails = useCallback(
    () => setSelectedActivityId(null),
    []
  );

  useEffect(() => {
    return () => {
      [addedFeedbackTimer, completionFeedbackTimer].forEach((timer) => {
        if (timer.current) window.clearTimeout(timer.current);
      });
    };
  }, []);

  function scheduleFeedbackClear(
    timer: typeof addedFeedbackTimer,
    callback: () => void,
    delay: number
  ) {
    if (timer.current) {
      window.clearTimeout(timer.current);
    }

    timer.current = window.setTimeout(callback, delay);
  }

  async function submitTask() {
    const title = newTask.trim();

    if (!title || adding) return;

    setAdding(true);

    try {
      await onAdd({
        title,
        pillar: newTaskPillar,
        activityKind: newTaskPillar === "cooking"
          ? cookingIdentity === "meal"
            ? getCustomMealActivityKind(mealSlot)
            : getCookingTaskActivityKind()
          : undefined,
      });
      setNewTask("");
      experience.playFeedback("entry-confirmed");

      if (experience.motionEnabled) {
        setShowAddedFeedback(true);
        scheduleFeedbackClear(
          addedFeedbackTimer,
          () => setShowAddedFeedback(false),
          420
        );
      }
    } finally {
      setAdding(false);
    }
  }

  async function addBrainstormTasks(tasks: string[]) {
    for (const task of tasks) {
      await onAdd({ title: task, pillar: "core" });
    }
    experience.playFeedback("task-added");
  }

  async function handleToggle(
    activity: PlannedActivity, completedOn?: string
  ) {
    const willComplete = !activity.completed;

    if (
      willComplete &&
      activity.id &&
      experience.motionEnabled
    ) {
      setCelebratingActivityId(activity.id);
      scheduleFeedbackClear(
        completionFeedbackTimer,
        () => setCelebratingActivityId(null),
        700
      );
    }

    await onToggle(activity, completedOn);
    experience.playFeedback(
      willComplete ? "task-completed" : "task-reopened"
    );

    if (!willComplete) {
      setShowCompleted(true);
    }
  }

  async function moveUnfinishedActivity(
    activity: PlannedActivity,
    scheduledDate: string,
    message: string
  ) {
    if (!activity.id) return;

    const previousDate = resolveActivityScheduledDate(activity, todayKey);
    if (!previousDate) return;

    await movePlannedActivity(activity.id, scheduledDate);
    experience.playFeedback("task-updated");
    activityUndo.show({
      message,
      undo: () => restorePlannedActivitySchedule(activity),
    });
  }

  async function moveAllUnfinishedToToday(activities: PlannedActivity[]) {
    const movable = activities.filter((activity) => activity.id);
    if (!movable.length) return;

    await Promise.all(
      movable.map((activity) => movePlannedActivity(activity.id!, todayKey))
    );
    experience.playFeedback("entry-confirmed");
    activityUndo.show({
      message: `${movable.length} ${movable.length === 1 ? "activity" : "activities"} added to Today`,
      undo: () => Promise.all(
        movable.map((activity) => restorePlannedActivitySchedule(activity))
      ).then(() => undefined),
    });
  }

  async function deleteUnfinishedActivity(activity: PlannedActivity) {
    if (!activity.id) return;

    await softDeletePlannedActivity(activity.id);
    experience.playFeedback("task-dismissed");
    activityUndo.show({
      message: "Activity deleted",
      undo: () => restoreSoftDeletedActivity(activity.id!),
    });
  }

  async function changeActivityPillar(
    activity: PlannedActivity,
    pillar: Pillar
  ) {
    if (!activity.id || pillar === activity.pillar) return;
    const previousPillar = activity.pillar;
    await updateActivityDetails(activity.id, { pillar });
    experience.playFeedback("task-updated");
    activityUndo.show({
      message: `Moved to ${pillarThemes[pillar].shortLabel}`,
      undo: () => updateActivityDetails(activity.id!, { pillar: previousPillar }),
    });
  }

  return (
    <section className="home-todo" aria-labelledby="home-todo-title">
      <div className="home-todo-heading">
        <div>
          <span className="home-todo-eyebrow">
            Today
          </span>

          <h2 id="home-todo-title" className="font-pixel">To Do</h2>
        </div>

        <div className="home-todo-heading-actions">
          <div className="home-todo-shortcuts">
            <Link to="/pomodoro" className="glass-button glass-button-compact" aria-label="Pomodoro" title="Pomodoro">
              <HourglassIcon />
            </Link>
            <button type="button" className="glass-button glass-button-compact" onClick={() => setBrainstormOpen(true)}>
              ✦ Brainstorm
            </button>
          </div>
          <span className="home-todo-count">
            {incompleteToday.length} remaining
          </span>
        </div>
      </div>

      <div
        className={[
          "home-todo-input-strip",
          showAddedFeedback ? "home-todo-input-strip-confirmed" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <PillarQuickSelect
          value={newTaskPillar}
          iconOnly
          label="Choose pillar for new task"
          onChange={setNewTaskPillar}
        />

        <input
          value={newTask}
          onChange={(event) =>
            setNewTask(event.target.value)
          }
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              submitTask();
            }
          }}
          placeholder={
            todayActivities.length === 0
              ? "What needs your attention?"
              : "Add another task..."
          }
          aria-label="Add a task for today"
          disabled={adding}
        />
      </div>

      {newTaskPillar === "cooking" && (
        <div className="home-todo-cooking-identity">
          <CookingIdentityPicker
            compact
            identity={cookingIdentity}
            mealSlot={mealSlot}
            onIdentityChange={setCookingIdentity}
            onMealSlotChange={setMealSlot}
          />
        </div>
      )}

      <div className="home-todo-content">
        <UnfinishedActivities
          activities={overdueActivities}
          todayKey={todayKey}
          onMoveAllToToday={moveAllUnfinishedToToday}
          onMoveToToday={(activity) =>
            moveUnfinishedActivity(activity, todayKey, "Moved to Today")
          }
          onReschedule={(activity, scheduledDate) =>
            moveUnfinishedActivity(
              activity,
              scheduledDate,
              "Activity rescheduled"
            )
          }
          onComplete={handleToggle}
          onDelete={deleteUnfinishedActivity}
          onChangePillar={changeActivityPillar}
          onOpenDetails={setSelectedActivityId}
        />

        {incompleteToday.length > 0 && (
          <div className="home-todo-group home-todo-today-list">
            {incompleteToday.map((activity) => (
              <HomeTodoItem
                key={activity.id}
                activity={activity}
                todayKey={todayKey}
                celebrating={
                  celebratingActivityId ===
                  activity.id
                }
                onToggle={handleToggle}
                onOpen={setSelectedActivityId}
                onFocus={(activityId) => navigate(`/focus/${activityId}`)}
                onChangePillar={changeActivityPillar}
              />
            ))}
          </div>
        )}

        {todayActivities.length === 0 && (
          <p className="home-todo-empty">
            Enjoy the day.
          </p>
        )}

        {allTodayComplete && (
          <div className="home-todo-finished">
            <strong>Everything’s done.</strong>
            <span>Enjoy the rest of your day.</span>
          </div>
        )}

        {completedToday.length > 0 && (
          <div className="home-todo-completed">
            <button
              type="button"
              className="home-todo-completed-toggle"
              onClick={() =>
                setShowCompleted((current) => !current)
              }
            >
              Completed ({completedToday.length})
              <span>
                {showCompleted ? "−" : "+"}
              </span>
            </button>

            {showCompleted && (
              <div className="home-todo-group home-todo-completed-list">
                {completedToday.map((activity) => (
                  <HomeTodoItem
                    key={activity.id}
                    activity={activity}
                    todayKey={todayKey}
                    onToggle={handleToggle}
                    onOpen={setSelectedActivityId}
                    onFocus={(activityId) => navigate(`/focus/${activityId}`)}
                    onChangePillar={changeActivityPillar}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <ActivityDetailsPanel
        activityId={selectedActivityId}
        onClose={closeActivityDetails}
        onMutation={activityUndo.show}
      />
      <TaskBrainstormModal
        open={brainstormOpen}
        onClose={() => setBrainstormOpen(false)}
        onAddTasks={addBrainstormTasks}
      />
      <ActivityUndoToast
        notice={activityUndo.notice}
        onDismiss={activityUndo.dismiss}
        onUndo={activityUndo.undo}
      />
    </section>
  );
}
