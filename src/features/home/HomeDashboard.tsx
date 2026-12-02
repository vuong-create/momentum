import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useLiveQuery } from "dexie-react-hooks";
import { Link, useNavigate } from "react-router-dom";

import {
  db,
  type PlannedActivity,
} from "../../database/db";
import {
  createPlannedActivity,
  completePlannedActivity,
  togglePlannedActivity as toggleActivityLifecycle,
} from "../activities/services/activityService";
import {
  isActivityVisible,
  resolveActivityScheduledDate,
} from "../activities/services/activityLifecycle";
import useScheduledWeeks from "../activities/hooks/useScheduledWeeks";

import {
  pillarThemes,
  type PillarKey,
} from "../../app/theme";

import useExperience from "../../experience/useExperience";
import SegmentedProgress from "../../components/SegmentedProgress";

import { getXPBreakdown } from "../xp/XPService";
import XPBreakdownModal from "../xp/components/XPBreakdownModal";
import ProgressionCelebration from "../xp/components/ProgressionCelebration";
import {
  acknowledgeProgressionHomeExperience,
  prepareProgressionHomeExperience,
  type ProgressionHomeExperience,
} from "../xp/progressionService";

import {
  getDailyQuote,
  type MomentumQuote,
} from "./quotes";
import { getDailyChineseIdiom, idiomAsQuote } from "./chineseIdioms";
import { createJournalEntry } from "../journal/services/journalService";
import { toggleBuiltInQuote } from "../journal/services/quoteService";
import { completeTrainingSession, getTrainingSessionIdFromActivity, reopenTrainingSession } from "../athletics/services/trainingBlockService";

import HomeTodo from "./components/HomeTodo";

import "./home-dashboard.css";
import "./components/home-todo.css";
import PixelTerminalClock from "./components/PixelTerminalClock";
import MomentumXPCard from "./components/MomentumXPCard";
import "./home-header.css";

const weekDayNames = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function padNumber(value: number) {
  return String(value).padStart(2, "0");
}

function toDateKey(date: Date) {
  return [
    date.getFullYear(),
    padNumber(date.getMonth() + 1),
    padNumber(date.getDate()),
  ].join("-");
}

function addDays(date: Date, amount: number) {
  const result = new Date(date);

  result.setDate(result.getDate() + amount);

  return result;
}

function getCurrentWeekStart(
  date = new Date()
) {
  const result = new Date(date);
  const currentDay = result.getDay();

  result.setDate(
    result.getDate() - currentDay
  );

  result.setHours(0, 0, 0, 0);

  return result;
}

export default function HomeDashboard() {
  const experience = useExperience();
  const navigate = useNavigate();
  const today = experience.now;
  const todayKey = toDateKey(today);

  const thoughtsRef =
    useRef<HTMLTextAreaElement>(null);

  const [thought, setThought] =
    useState("");

  const [xpBreakdownOpen, setXPBreakdownOpen] =
    useState(false);
  const [progressionExperience, setProgressionExperience] =
    useState<ProgressionHomeExperience | null>(null);
  const progressionPreparing = useRef(false);

  const [
    thoughtStatus,
    setThoughtStatus,
  ] = useState<string | null>(null);

  useScheduledWeeks(toDateKey(getCurrentWeekStart(new Date(`${todayKey}T00:00:00`))));
  const liveTasks = useLiveQuery(() => db.plannedActivities.toArray());

  const tasks = useMemo(
    () => liveTasks ?? [],
    [liveTasks]
  );

  const liveXPEvents = useLiveQuery(
    () => db.xpEvents.toArray(),
    []
  );

  const xpEvents = useMemo(
    () => liveXPEvents ?? [],
    [liveXPEvents]
  );

  const savedQuotes =
    useLiveQuery(
      () => db.savedQuotes.toArray(),
      []
    ) ?? [];

  const quote = getDailyQuote(todayKey);
  const idiom = getDailyChineseIdiom(todayKey);
  const idiomQuote = idiomAsQuote(idiom);

  const quoteSaved = savedQuotes.some(
    (savedQuote) =>
      savedQuote.quoteKey === quote.id &&
      !savedQuote.deletedAt
  );
  const idiomSaved = savedQuotes.some(
    (savedQuote) => savedQuote.quoteKey === idiom.id && !savedQuote.deletedAt
  );

  const xpSummary = useMemo(
    () => getXPBreakdown(xpEvents),
    [xpEvents]
  );

  useEffect(() => {
    if (progressionPreparing.current || progressionExperience) return;
    progressionPreparing.current = true;
    void prepareProgressionHomeExperience(new Date(`${todayKey}T12:00:00`))
      .then((next) => {
        if (next.weeklyResult || next.levelUp) {
          setProgressionExperience(next);
          experience.playFeedback(
            next.levelUp || next.weeklyResult?.perfectWeek
              ? "level-up"
              : "task-completed",
          );
        }
      })
      .finally(() => {
        progressionPreparing.current = false;
      });
  }, [experience, progressionExperience, todayKey, xpSummary.globalProgression.level]);

  function closeProgressionExperience() {
    if (!progressionExperience) return;
    void acknowledgeProgressionHomeExperience(progressionExperience).then(() => {
      setProgressionExperience(null);
    });
  }

  const todayActivities = useMemo(
    () =>
      tasks.filter(
        (activity) =>
          isActivityVisible(activity) &&
          resolveActivityScheduledDate(activity, todayKey) ===
          todayKey
      ),
    [tasks, todayKey]
  );

  const overdueActivities = useMemo(
    () =>
      tasks
        .filter((activity) => {
          const scheduledDate =
            resolveActivityScheduledDate(activity, todayKey);

          return (
            isActivityVisible(activity) &&
            Boolean(scheduledDate) &&
            scheduledDate! < todayKey &&
            !activity.habitId &&
            !activity.completed
          );
        })
        .sort((first, second) =>
          (
            resolveActivityScheduledDate(first, todayKey) ?? ""
          ).localeCompare(
            resolveActivityScheduledDate(second, todayKey) ?? ""
          )
        ),
    [tasks, todayKey]
  );

  const weekStart = useMemo(
    () =>
      getCurrentWeekStart(
        new Date(`${todayKey}T00:00:00`)
      ),
    [todayKey]
  );

  const weekDays = useMemo(
    () =>
      weekDayNames.map(
        (dayName, index) => {
          const date = addDays(
            weekStart,
            index
          );

          const dateKey =
            toDateKey(date);

          const activities =
            tasks.filter(
              (activity) =>
                isActivityVisible(activity) &&
                resolveActivityScheduledDate(
                  activity,
                  todayKey
                ) === dateKey
            );

          return {
            dayName,
            shortDayName:
              dayName.slice(0, 3),
            date,
            dateKey,
            activities,
            completed:
              activities.filter(
                (activity) =>
                  activity.completed
              ).length,
            isToday:
              dateKey === todayKey,
          };
        }
      ),
    [tasks, todayKey, weekStart]
  );

  const weeklyActivities =
    weekDays.flatMap(
      (day) => day.activities
    );

  const weeklyCompleted =
    weeklyActivities.filter(
      (activity) =>
        activity.completed
    ).length;

  const weeklyPercentage =
    weeklyActivities.length > 0
      ? Math.round(
          (
            weeklyCompleted /
            weeklyActivities.length
          ) * 100
        )
      : 0;

  useEffect(() => {
    const textarea =
      thoughtsRef.current;

    if (!textarea) {
      return;
    }

    textarea.style.height = "auto";

    textarea.style.height = `${Math.max(
      textarea.scrollHeight,
      92
    )}px`;
  }, [thought]);

  async function addTodayActivity(
    input: { title: string; pillar?: PlannedActivity["pillar"]; activityKind?: string }
  ) {
    await createPlannedActivity({
      title: input.title,
      scheduledDate: todayKey,
      pillar: input.pillar ?? "core",
      activityKind: input.activityKind,
      difficulty: "medium",
    });
  }

  async function togglePlannedActivity(
    activity: PlannedActivity, completedOn?: string
  ) {
    if (!activity.id) {
      return;
    }

    const trainingSessionId = getTrainingSessionIdFromActivity(activity);
    if (trainingSessionId) {
      if (activity.completed) await reopenTrainingSession(trainingSessionId);
      else await completeTrainingSession(trainingSessionId, completedOn);
      return;
    }
    if (completedOn) await completePlannedActivity(activity.id, completedOn);
    else await toggleActivityLifecycle(activity.id);
  }

  async function toggleQuote(
    quoteToToggle: MomentumQuote
  ) {
    await toggleBuiltInQuote(quoteToToggle);
    experience.playFeedback("task-updated");
  }

  function clearThoughtWithStatus(
    status: string
  ) {
    setThoughtStatus(status);

    window.setTimeout(() => {
      setThought("");
    }, 250);

    window.setTimeout(() => {
      setThoughtStatus(null);
    }, 1400);
  }

  async function saveToJournal() {
    const text = thought.trim();

    if (!text) {
      return;
    }

    await createJournalEntry({
      text,
      entryDate: todayKey,
    });

    experience.playFeedback("task-added");

    clearThoughtWithStatus(
      "Saved to Journal"
    );
  }

  function continueInJournal() {
    const text = thought.trim();

    if (!text) {
      return;
    }

    localStorage.setItem(
      "momentum-journal-draft",
      text
    );

    sessionStorage.setItem(
      "momentum.journal.tab",
      "today"
    );

    setThoughtStatus(
      "Opening Journal"
    );

    window.setTimeout(() => {
      navigate("/journal");
    }, 400);
  }

  return (
    <div className="living-home">
      {import.meta.env.VITE_MOMENTUM_TEST ? <>
        <header className="instrument-home-header"><section className="living-home-time"><div className="instrument-time-heading"><span>Local time</span><span>{new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(today)}</span></div><PixelTerminalClock /></section><section className="instrument-reflection" aria-label="Daily reflection"><article className="daily-quote">
              <blockquote className="font-quote">“{quote.text}”</blockquote>
              <div className="daily-reflection-footer">
                <cite>— {quote.author}</cite>
                <button
                  type="button"
                  aria-pressed={quoteSaved}
                  aria-label={`${quoteSaved ? "Remove" : "Save"} quote by ${quote.author}`}
                  className={`daily-quote-save${quoteSaved ? " daily-quote-save-active" : ""}`}
                  onClick={() => toggleQuote(quote)}
                >
                  {quoteSaved ? "♥ Saved" : "♡ Save"}
                </button>
              </div>
            </article></section></header>
        <aside className="instrument-home-companion"><MomentumXPCard summary={xpSummary} expanded={xpBreakdownOpen} onOpen={() => setXPBreakdownOpen(true)} /><article className="daily-idiom">
              <div className="daily-idiom-heading">
                <strong lang="zh-Hant">{idiom.text}</strong>
                <button
                  type="button"
                  aria-pressed={idiomSaved}
                  aria-label={`${idiomSaved ? "Remove" : "Save"} Chinese idiom ${idiom.text}`}
                  className={`daily-quote-save${idiomSaved ? " daily-quote-save-active" : ""}`}
                  onClick={() => toggleQuote(idiomQuote)}
                >
                  {idiomSaved ? "♥ Saved" : "♡ Save"}
                </button>
              </div>
              <span>{idiom.pinyin}</span>
              <p>{idiom.meaning}</p>
            </article></aside>
      </> : (      <header className="home-masthead">
        <div className="living-home-header">
          <section className="living-home-date-copy" aria-label="Today's date">
            <span className="living-home-label">
              Today <span aria-hidden="true">/</span> {new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(today)}
            </span>
            <h1 className="font-pixel">
              {new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric" }).format(today)}
            </h1>
          </section>

          <section className="living-home-time" aria-label="Current time">
            <span className="living-home-label">Local time</span>
            <PixelTerminalClock />
          </section>

          <MomentumXPCard
            summary={xpSummary}
            expanded={xpBreakdownOpen}
            onOpen={() => setXPBreakdownOpen(true)}
          />
        </div>

        <section className="living-home-atmosphere" aria-label="Daily reflection">
          <div className="daily-words">
            <article className="daily-quote">
              <blockquote className="font-quote">“{quote.text}”</blockquote>
              <div className="daily-reflection-footer">
                <cite>— {quote.author}</cite>
                <button
                  type="button"
                  aria-pressed={quoteSaved}
                  aria-label={`${quoteSaved ? "Remove" : "Save"} quote by ${quote.author}`}
                  className={`daily-quote-save${quoteSaved ? " daily-quote-save-active" : ""}`}
                  onClick={() => toggleQuote(quote)}
                >
                  {quoteSaved ? "♥ Saved" : "♡ Save"}
                </button>
              </div>
            </article>
            <article className="daily-idiom">
              <div className="daily-idiom-heading">
                <strong lang="zh-Hant">{idiom.text}</strong>
                <button
                  type="button"
                  aria-pressed={idiomSaved}
                  aria-label={`${idiomSaved ? "Remove" : "Save"} Chinese idiom ${idiom.text}`}
                  className={`daily-quote-save${idiomSaved ? " daily-quote-save-active" : ""}`}
                  onClick={() => toggleQuote(idiomQuote)}
                >
                  {idiomSaved ? "♥ Saved" : "♡ Save"}
                </button>
              </div>
              <span>{idiom.pinyin}</span>
              <p>{idiom.meaning}</p>
            </article>
          </div>
        </section>
      </header>
)}

      <main className="living-home-main">
        <HomeTodo
          todayActivities={
            todayActivities
          }
          overdueActivities={
            overdueActivities
          }
          onAdd={addTodayActivity}
          onToggle={
            togglePlannedActivity
          }
        />
      </main>

      <section className="home-week-view">
        <div className="home-week-heading">
          <div>
            <span className="living-home-label">
              This Week
            </span>

            <h2 className="font-pixel">
              Weekly Progress
            </h2>
          </div>

          <div className="home-week-summary">
            <Link to="/progress">View history ↗</Link>
            <strong>
              {weeklyPercentage}%
            </strong>

            <span>
              {weeklyCompleted} of{" "}
              {weeklyActivities.length}{" "}
              activities
            </span>
          </div>
        </div>

        <SegmentedProgress
          value={weeklyPercentage}
          label={`${weeklyPercentage}% of weekly activities completed`}
          className="home-week-segments"
        />

        <div className="home-week-grid">
          {weekDays.map((day) => (
            <article
              className={[
                "home-week-day",
                day.isToday
                  ? "home-week-day-today"
                  : "",
              ]
                .filter(Boolean)
                .join(" ")}
              key={day.dateKey}
            >
              <header>
                <div>
                  <span>
                    {day.shortDayName}
                  </span>

                  <strong>
                    {day.date.getDate()}
                  </strong>
                </div>

                <small>
                  {day.completed}/
                  {day.activities.length}
                </small>
              </header>

              <div className="home-week-day-content">
                {day.activities.length ===
                0 ? (
                  <span className="home-week-open">
                    Open
                  </span>
                ) : (
                  day.activities
                    .slice(0, 3)
                    .map((activity) => {
                      const theme =
                        pillarThemes[
                          activity.pillar as PillarKey
                        ];

                      return (
                        <div
                          className={[
                            "home-week-task",
                            theme.className,
                            activity.completed
                              ? "home-week-task-complete"
                              : "",
                          ]
                            .filter(Boolean)
                            .join(" ")}
                          key={activity.id}
                        >
                          <span />

                          <p>
                            {activity.title}
                          </p>
                        </div>
                      );
                    })
                )}

                {day.activities.length >
                  3 && (
                  <small className="home-week-more">
                    +
                    {day.activities.length -
                      3}{" "}
                    more
                  </small>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="home-thoughts home-thoughts-quiet">
        <div className="home-thoughts-heading">
          <div>
            <span className="living-home-label">End note</span>
            <h2 className="font-pixel">Thoughts</h2>
          </div>
          <span>Leave something worth remembering.</span>
        </div>

        <div
          className={[
            "home-thoughts-box",
            thoughtStatus ? "home-thoughts-box-saving" : "",
          ].filter(Boolean).join(" ")}
        >
          <textarea
            ref={thoughtsRef}
            value={thought}
            onChange={(event) => setThought(event.target.value)}
            placeholder="A thought from today…"
            aria-label="Thoughts"
          />

          {thoughtStatus && (
            <span className="home-thought-status">✓ {thoughtStatus}</span>
          )}
        </div>

        <div
          className={[
            "home-thought-actions",
            thought.trim() ? "home-thought-actions-visible" : "",
          ].filter(Boolean).join(" ")}
        >
          <button type="button" onClick={saveToJournal}>Save to Journal</button>
          <button type="button" onClick={continueInJournal}>Continue writing</button>
        </div>
      </section>

      <XPBreakdownModal
        events={xpEvents}
        open={xpBreakdownOpen}
        onClose={() => setXPBreakdownOpen(false)}
      />
      <ProgressionCelebration
        experience={progressionExperience}
        onContinue={closeProgressionExperience}
      />
    </div>
  );
}
