import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { clockLabel, pomodoroPhases, readOpenPomodoro, remainingTime } from "./pomodoroService";
import "./pomodoro-dock.css";

export default function PomodoroDockIndicator() {
  const timer = useLiveQuery(readOpenPomodoro);
  const [now, setNow] = useState(() => Date.now());
  const running = timer?.status === "running";
  useEffect(() => {
    if (!running) return;
    const update = () => setNow(Date.now());
    const interval = window.setInterval(update, 250);
    document.addEventListener("visibilitychange", update);
    return () => { window.clearInterval(interval); document.removeEventListener("visibilitychange", update); };
  }, [running]);
  if (!timer) return null;
  const remaining = remainingTime(timer, now);
  const ratio = remaining / timer.durationMs;
  const mode = pomodoroPhases[timer.phase].label;
  return <Link to="/pomodoro" className="pomodoro-dock-indicator" data-paused={!running}
    aria-label={`Open Pomodoro timer, ${mode}, ${running ? "running" : "paused"}`}>
    <span className="pomodoro-dock-track" aria-hidden="true"><i style={{ "--pomo-remaining": ratio } as React.CSSProperties} /></span>
    <span className="pomodoro-dock-preview" aria-hidden="true">
      <span>{running ? mode : `Paused · ${mode}`}</span><strong className="font-pixel">{clockLabel(remaining)}</strong>
    </span>
  </Link>;
}
