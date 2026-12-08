import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type FocusPhase } from "../../database/db";
import useExperience from "../../experience/useExperience";
import GlassTabs from "../../components/GlassTabs";
import PixelHourglass from "./PixelHourglass";
import { changePomodoro, clockLabel, pomodoroPhases, remainingTime, startPomodoro } from "./pomodoroService";
import "./pomodoro.css";

const phases = Object.entries(pomodoroPhases) as [FocusPhase, typeof pomodoroPhases.focus][];
const dateLabel = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const minutesLabel = (ms: number) => ms > 0 && ms < 60_000 ? "<1 min" : `${Math.floor(ms / 60_000)} min`;

export default function PomodoroPage() {
  const experience = useExperience();
  const sessions = useLiveQuery(() => db.pomodoroSessions.orderBy("startedAt").reverse().toArray());
  const open = sessions?.find(session => session.status === "running" || session.status === "paused");
  const recent = sessions?.filter(session => session.endedAt !== undefined) ?? [];
  const latest = recent[0];
  const [phase, setPhase] = useState<FocusPhase>("focus");
  const [minutes, setMinutes] = useState("25");
  const [now, setNow] = useState(() => Date.now());
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [quiet, setQuiet] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [setupChanged, setSetupChanged] = useState(false);
  const running = open?.status === "running";
  const justCompleted = !open && latest?.status === "completed" && !setupChanged;
  const remaining = open ? remainingTime(open, now) : justCompleted ? 0 : Math.max(0, Math.min(120, Number(minutes) || 0)) * 60_000;
  const progress = open ? 1 - remaining / open.durationMs : Number(justCompleted);
  const status = running ? (remaining > 0 ? "Running" : "Finishing…") : open ? "Paused" :
    justCompleted ? `${pomodoroPhases[latest.phase].label} complete` : "Ready";
  const completedFocus = recent.filter(session => session.phase === "focus" && session.status === "completed").length;
  const focusedTime = recent.reduce((total, session) => total + (session.phase === "focus" ? session.durationMs - session.remainingMs : 0),
    open?.phase === "focus" ? open.durationMs - remaining : 0);

  useEffect(() => {
    if (!running) return;
    const refresh = () => setNow(Date.now());
    const interval = window.setInterval(refresh, 250);
    document.addEventListener("visibilitychange", refresh);
    return () => { window.clearInterval(interval); document.removeEventListener("visibilitychange", refresh); };
  }, [running]);

  async function run(action: () => Promise<unknown>) {
    if (working) return;
    setWorking(true);
    setError("");
    try { await action(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update the timer."); }
    finally { setNow(Date.now()); setWorking(false); }
  }
  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!open) void run(async () => { await startPomodoro(phase, Number(minutes)); setSetupChanged(false); });
  }
  function change(action: "pause" | "resume" | "end") {
    if (open?.id === undefined) return;
    const id = open.id;
    void run(async () => {
      if (await changePomodoro(id, action)) experience.playFeedback("focus-phase");
    });
  }

  return <div className="pomodoro-page" data-quiet={quiet}>
    <header className="pomodoro-heading">
      <div><span className="text-label">Focus timer</span><h1 className="font-pixel app-page-title">Pomodoro</h1></div>
      <div className="pomodoro-actions"><Link className="glass-button" to="/">← Home</Link>
        <button className="glass-button" type="button" aria-pressed={quiet} onClick={() => setQuiet(value => !value)}>{quiet ? "Exit quiet view" : "Quiet view"}</button>
      </div>
    </header>
    <section className="pomodoro-stage" aria-label="Pomodoro timer">
      <p className="pomodoro-status" role="status">{status}{open && ` · ${pomodoroPhases[open.phase].label}`}</p>
      <PixelHourglass progress={progress} running={!!running && remaining > 0 && experience.animationsEnabled} />
      <div className="pomodoro-countdown font-pixel" role="timer" aria-label="Time remaining">{clockLabel(remaining)}</div>
      <form onSubmit={start} className="pomodoro-controls">
        {!open && <div className="pomodoro-settings">
          <GlassTabs label="Timer mode" tabs={phases.map(([id, option]) => ({ id, label: option.label }))} value={phase}
            onChange={key => { setPhase(key); setMinutes(String(pomodoroPhases[key].minutes)); setError(""); setSetupChanged(true); }} />
          <label>Minutes<input type="number" min="1" max="120" step="1" inputMode="numeric" required value={minutes}
            onChange={event => { setMinutes(event.target.value); setSetupChanged(true); }} /></label>
        </div>}
        <div className="pomodoro-actions pomodoro-actions-main">
          {!open ? <button type="submit" className="glass-button glass-button-primary" disabled={!sessions || working}>Start timer</button> : <>
            <button type="button" className="glass-button glass-button-primary" disabled={working} onClick={() => change(running ? "pause" : "resume")}>{running ? "Pause" : "Resume"}</button>
            <button className="glass-button" type="button" disabled={working} onClick={() => change("end")}>End timer</button>
          </>}
        </div>
        {error && <p className="pomodoro-error" role="alert">{error}</p>}
      </form>
    </section>
    {!quiet && <section className="pomodoro-history" aria-labelledby="pomodoro-history-title">
      <header><h2 className="app-section-title" id="pomodoro-history-title">Session history</h2>
        <dl className="pomodoro-stats">
          <div><dt>Timers started</dt><dd>{sessions?.length ?? "—"}</dd></div>
          <div><dt>Focus sessions completed</dt><dd>{completedFocus}</dd></div>
          <div><dt>Focused time</dt><dd>{minutesLabel(focusedTime)}</dd></div>
        </dl>
      </header>
      {recent.length ? <ul>{recent.slice(0, showAll ? undefined : 6).map(session => <li key={session.id}>
        <div><strong>{pomodoroPhases[session.phase].label}</strong><time dateTime={new Date(session.startedAt).toISOString()}>{dateLabel.format(session.startedAt)}</time></div>
        <span>{minutesLabel(session.durationMs - session.remainingMs)} · {session.status === "completed" ? "Completed" : "Ended early"}</span>
      </li>)}</ul> : <p>{sessions ? "No finished timers yet." : "Loading history…"}</p>}
      {recent.length > 6 && <button className="glass-button" type="button" onClick={() => setShowAll(value => !value)}>{showAll ? "Show less" : "Show all sessions"}</button>}
    </section>}
  </div>;
}
