import { useEffect, useState } from "react";

import { clockParts } from "../services/clockService";
import "./pixel-terminal-clock.css";

export default function PixelTerminalClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 1_000);
    return () => window.clearInterval(interval);
  }, []);

  const { hour, minute, period } = clockParts(now);

  const elapsed = (now.getMinutes() % 30) * 60 + now.getSeconds();
  const elapsedLabel = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;

  return (
    <>
    <time className="pixel-terminal-clock" dateTime={now.toISOString()} aria-label={`Current time ${hour}:${minute} ${period}`}>
      <span className="pixel-terminal-time" aria-hidden="true">
        <span>{hour}</span>
        <i>:</i>
        <span key={`${hour}:${minute}`} className="pixel-terminal-minute">{minute}</span>
        <small>{period}</small>
      </span>
    </time>
    {import.meta.env.VITE_MOMENTUM_TEST && <div className="instrument-timer"><div className="instrument-timer-track" role="progressbar" aria-label="Current half hour" aria-valuemin={0} aria-valuemax={1800} aria-valuenow={elapsed} aria-valuetext={`${elapsedLabel} elapsed of 30 minutes`}><span style={{ transform: `scaleX(${elapsed / 1800})` }} /></div><div className="instrument-timer-labels" aria-hidden="true"><span>{elapsedLabel} elapsed</span><span>30 min · resets at :00 / :30</span></div></div>}
    </>
  );
}
