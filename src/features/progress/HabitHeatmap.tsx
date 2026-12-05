import { useEffect, useRef, useState } from "react";
import { habitDay, weekdayNames, type HabitView } from "./habitAtlas";
import { offset } from "./habitService";

const direction: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };
const month = (day: string) => new Date(day + "T12:00:00").toLocaleDateString(undefined, { month: "short" });

export default function HabitHeatmap({ view, first, weeks, today, selected, onSelect }: {
  view: HabitView; first: string; weeks: number; today: string; selected?: string; onSelect: (day: string) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState<string>();
  const tabStop = focused && focused >= first && focused <= today ? focused : today;
  useEffect(() => {
    if (track.current) track.current.scrollLeft = track.current.scrollWidth;
  }, [first, weeks]);
  return <div className="atlas-calendar" aria-label={view.habit.title + " heatmap"}>
    <div className="atlas-weekday-axis" aria-hidden="true"><span />{weekdayNames.map(name => <span key={name}>{name}</span>)}</div>
    <div className="atlas-calendar-scroll" ref={track}>
      <div className="atlas-calendar-weeks">
        {Array.from({ length: weeks }, (_, index) => {
          const start = offset(first, index * 7);
          const end = offset(start, 6);
          return <div className="atlas-calendar-week" key={start}>
            <small aria-hidden="true">{index === 0 ? month(start) : start.endsWith("-01") || start.slice(0, 7) !== end.slice(0, 7) ? month(end) : ""}</small>
            {weekdayNames.map((_, row) => {
              const date = offset(start, row);
              const entry = view.entries.get(date);
              const scheduled = habitDay(view, date);
              const state = date > today ? "future" : entry ? "done" : scheduled;
              const label = date + " · " + (entry ? `Done${entry.option ? " · " + entry.option : ""}` :
                scheduled === "due" ? "Scheduled, not logged" : scheduled === "optional" ? "Optional, not logged" : "Not scheduled");
              return <button type="button" key={date} data-date={date} data-state={state} data-today={date === today}
                disabled={date > today} tabIndex={date === tabStop ? 0 : -1} title={label} aria-label={label}
                aria-pressed={selected === date} onFocus={() => setFocused(date)} onClick={() => onSelect(date)} onKeyDown={event => {
                  const delta = direction[event.key];
                  if (!delta) return;
                  event.preventDefault();
                  track.current?.querySelector<HTMLButtonElement>(`[data-date="${offset(date, delta)}"]:not(:disabled)`)?.focus();
                }} />;
            })}
          </div>;
        })}
      </div>
    </div>
  </div>;
}
