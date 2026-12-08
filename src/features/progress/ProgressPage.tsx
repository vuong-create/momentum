import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type Pillar } from "../../database/db";
import { homePillars, pillarThemes } from "../../app/theme";
import { getChineseActivityDefinition } from "../chinese/activityCatalog";
import { completionDay, offset, sunday, todayKey } from "./habitService";
import "./progress.css";

const colors: Record<Pillar, string> = {
  core: "#b6a7df", athletics: "#8eb7de", chinese: "#df8c93",
  cooking: "var(--pillar-cooking)", finance: "#86b996", happiness: "var(--pillar-journal)",
};
const label = (day: string, options: Intl.DateTimeFormatOptions) => new Date(day + "T12:00:00").toLocaleDateString("en-US", options);

export default function ActivityHistory() {
  const today = todayKey();
  const [weeks, setWeeks] = useState(12);
  const [pillar, setPillar] = useState("all");
  const [selected, setSelected] = useState(today);
  const track = useRef<HTMLDivElement>(null);
  const data = useLiveQuery(async () => {
    const [tasks, chinese] = await Promise.all([db.plannedActivities.toArray(), db.chineseActivities.toArray()]);
    return { tasks, chinese };
  });
  const days = useMemo(() => {
    const map = new Map<string, string[]>();
    const add = (date: string, title: string) => {
      const items = map.get(date) ?? [];
      items.push(title);
      map.set(date, items);
    };
    for (const item of data?.tasks ?? []) {
      const date = completionDay(item);
      if (date && (pillar === "all" || item.pillar === pillar)) add(date, item.title);
    }
    if (pillar === "all" || pillar === "chinese") for (const item of data?.chinese ?? []) {
      if (!item.deletedAt && !item.plannedActivityId) add(item.date, getChineseActivityDefinition(item.type).label);
    }
    return map;
  }, [data, pillar]);
  const start = offset(sunday(today), -7 * (weeks - 1));
  useEffect(() => { if (track.current) track.current.scrollLeft = track.current.scrollWidth; }, [weeks]);
  return <div className="progress-page" style={{ "--pixel-ink": colors[pillar === "all" ? "core" : pillar as Pillar] } as CSSProperties}>
    <Link to="/progress">← Progress</Link><header><small>MOMENTUM / HISTORY</small><h1 className="font-pixel app-page-title">Activity history</h1></header>
    <section className="progress-calendar" aria-label="Activity calendar">
      <div className="habit-tools">
        <label>Pillar<select value={pillar} onChange={e => setPillar(e.target.value)}><option value="all">All pillars</option>
          {(["core", ...homePillars] as Pillar[]).map(key => <option key={key} value={key}>{pillarThemes[key].shortLabel}</option>)}
        </select></label>
        <label>Range<select value={weeks} onChange={e => { setWeeks(Number(e.target.value)); setSelected(today); }}>
          <option value={12}>12 weeks</option><option value={53}>Year</option>
        </select></label>
      </div>
      <div className="pixel-atlas" data-range={weeks}>
        <div className="pixel-axis">{["", "Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map(day => <small key={day}>{day}</small>)}</div>
        <div className="pixel-scroll" ref={track}><div className="pixel-weeks" style={{ gridTemplateColumns: `repeat(${weeks}, var(--cell))` }}>
          {Array.from({ length: weeks }, (_, week) => {
            const first = offset(start, 7 * week), last = offset(first, 6);
            return <div className="pixel-week" key={first}>
              <small>{week === 0 || first.slice(0, 7) !== last.slice(0, 7) || first.endsWith("-01") ? label(last, { month: "short" }) : ""}</small>
              {Array.from({ length: 7 }, (_, i) => {
                const day = offset(first, i), count = days.get(day)?.length ?? 0;
                const text = `${day} · ${count} completions`;
                return <button type="button" key={day} disabled={day > today} data-day={day} data-level={count < 3 ? count : count < 5 ? 3 : 4}
                  data-today={day === today} aria-label={text} title={text} aria-pressed={day === selected} tabIndex={day === selected ? 0 : -1}
                  onClick={() => setSelected(day)} onKeyDown={event => {
                    const delta = ({ ArrowUp: -1, ArrowDown: 1, ArrowRight: 7, ArrowLeft: -7 } as Record<string, number>)[event.key];
                    if (!delta) return;
                    event.preventDefault();
                    const next = offset(day, delta);
                    if (next >= start && next <= today) {
                      setSelected(next);
                      track.current?.querySelector<HTMLButtonElement>(`[data-day="${next}"]`)?.focus();
                    }
                  }} />;
              })}
            </div>;
          })}
        </div></div>
      </div>
      <p className="pixel-legend">Completions per day {[0, 1, 2, 3, 4].map(level => <span key={level}><i data-level={level} />{["0", "1", "2", "3–4", "5+"][level]}</span>)}</p>
    </section>
    <section className="progress-detail">
      <small>{label(selected, { weekday: "long" })} · {selected.slice(0, 4)}</small><h2>{label(selected, { month: "long", day: "numeric" })}</h2>
      {days.get(selected)?.length ? <ul>{days.get(selected)!.map((title, i) => <li key={i}>{title}</li>)}</ul>
        : <p>{data ? "No completions recorded." : "Loading history…"}</p>}
    </section>
  </div>;
}
