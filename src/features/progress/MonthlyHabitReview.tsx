import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import HabitIcon from "./HabitIcon";
import type { HabitView } from "./habitAtlas";
import { buildMonthlyHabitReview, shiftHabitMonth } from "./habitMonthData";
import "./monthly-habit-review.css";

const statusLabel = {
  done: "Done", missed: "Missed", open: "Still open today",
  off: "Not scheduled", optional: "Optional", future: "Future date",
};
const monthFormat = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric", timeZone: "UTC" });
const dateFormat = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", timeZone: "UTC" });
const weekdayFormat = new Intl.DateTimeFormat(undefined, { weekday: "short", timeZone: "UTC" });
const utc = (day: string) => new Date(day + "T12:00:00Z");

export default function MonthlyHabitReview({ views, today }: { views: HabitView[]; today: string }) {
  const currentMonth = today.slice(0, 7);
  const [selected, setSelected] = useState<string>();
  const month = selected ?? currentMonth;
  const { weeks, rows, daily, totals } = useMemo(() => buildMonthlyHabitReview(views, month, today), [views, month, today]);
  const monthLabel = monthFormat.format(utc(month + "-01"));
  const max = Math.max(1, ...daily.map(item => item.count ?? 0));
  const weekStarts = new Set(weeks.map(week => week.days[0]));
  const width = 720;
  const step = width / daily.length;
  const y = (value: number) => 96 - 88 * value / max;
  const trend = daily.flatMap(({ count }, i) => count === null ? []
    : [`${i === 0 || daily[i - 1].count === null ? "M" : "L"}${(i + .5) * step} ${y(count)}`]).join(" ");

  const changeMonth = (delta: number) => {
    const next = shiftHabitMonth(month, delta);
    setSelected(next === currentMonth ? undefined : next);
  };

  return <section className="habit-surface habit-month" aria-labelledby="habit-month-heading">
    <header className="habit-month-header">
      <div><small className="atlas-kicker">Monthly review</small>
        <h2 className="app-section-title" id="habit-month-heading">{monthLabel}</h2></div>
      <div className="habit-controls" aria-label="Month navigation" role="group">
        <button type="button" className="glass-button glass-button-compact" aria-label="Previous habit month" onClick={() => changeMonth(-1)}><ArrowLeft size={16} aria-hidden="true" /></button>
        <button type="button" className="glass-button glass-button-compact" onClick={() => setSelected(undefined)} disabled={month === currentMonth}>This month</button>
        <button type="button" className="glass-button glass-button-compact" aria-label="Next habit month" onClick={() => changeMonth(1)} disabled={month >= currentMonth}><ArrowRight size={16} aria-hidden="true" /></button>
      </div>
    </header>

    <div className="habit-metrics habit-month-metrics" role="status" aria-atomic="true">
      {[[ "Habits tracked", rows.length ], [ "Check-ins", totals.logged ], [ "Scheduled done", `${totals.onSchedule} / ${totals.due}` ],
        [ "Consistency", totals.rate === null ? "—" : `${totals.rate}%` ]].map(([label, value]) =>
        <div key={label}><small>{label}</small><strong className="font-pixel">{value}</strong></div>)}
    </div>
    {rows.length === 0 ? <p className="habit-empty">No habits were tracked this month with the current filters.</p> : <>
      <p className="habit-month-scroll-hint">Scroll sideways for later dates and monthly totals.</p>
      <div className="habit-month-scroll" role="region" aria-label="Scrollable monthly habit grid" tabIndex={0} key={month}>
        <table className="habit-month-grid" aria-label={`Daily habit check-ins for ${monthLabel}`}>
          <colgroup><col className="habit-month-name-column" /></colgroup>
          {weeks.map(week => <colgroup key={week.start} span={week.days.length} />)}
          <colgroup><col className="habit-month-total-column" /></colgroup>
          <thead>
            <tr><th scope="col" rowSpan={2} className="habit-month-name">Habit</th>
              {weeks.map((week, i) => <th key={week.start} colSpan={week.days.length} scope="colgroup" className="habit-month-week"
                aria-label={`Week ${i + 1}`}>{week.days.length <= 2 ? `W${i + 1}` : `Week ${i + 1}`}</th>)}
              <th scope="col" rowSpan={2}>Month total</th>
            </tr>
            <tr>{weeks.flatMap(week => week.days.map((day, i) => <th key={day} scope="col" className={i === 0 ? "habit-month-week-start" : undefined}
              data-today={day === today} title={dateFormat.format(utc(day))}>
              <small>{weekdayFormat.format(utc(day)).slice(0, 2)}</small>{Number(day.slice(-2))}
            </th>))}</tr>
          </thead>
          <tbody>{rows.map(({ habit, cells, logged, due, onSchedule, rate }) => <tr key={habit.id}>
            <th scope="row" className="habit-month-name">
              <span className="habit-identity"><HabitIcon id={habit.icon} /><span>{habit.title}</span></span>
            </th>
            {cells.map(({ day, state, option }) => <td key={day} data-today={day === today}
              className={weekStarts.has(day) ? "habit-month-week-start" : undefined}
              title={`${habit.title} · ${dateFormat.format(utc(day))} · ${statusLabel[state]}${option ? ` · ${option}` : ""}`}>
              <span className="habit-month-pixel" data-state={state} aria-hidden="true" />
              <span className="habit-month-visually-hidden">{statusLabel[state]}{option ? `: ${option}` : ""}</span>
            </td>)}
            <td className="habit-month-total">
              <strong>{logged}</strong> <small>logged</small>
              {due > 0 && <><small>{onSchedule}/{due} scheduled</small><span className="habit-month-meter" aria-hidden="true"><i style={{ width: `${rate}%` }} /></span></>}
            </td>
          </tr>)}</tbody>
          <tfoot><tr><th className="habit-month-name" scope="row">Daily check-ins</th>
            {daily.map(({ day, count }) => <td key={day} title={count === null ? "No habit scheduled or logged" : `${count} check-ins`}>{count ?? "—"}</td>)}
            <td>{totals.logged} total</td>
          </tr></tfoot>
        </table>
      </div>
      <div className="habit-month-legend" aria-label="Habit calendar legend">
        {Object.entries(statusLabel).map(([state, label]) => <span key={state}><i className="habit-month-pixel" data-state={state} aria-hidden="true" />{label}</span>)}
      </div>
      <div className="habit-month-trend">
        <h3>Daily check-ins</h3>
        <p>See how often you checked in across the month. Future dates and days with no scheduled or logged habits are left blank.</p>
        <div className="habit-month-chart" aria-hidden="true">
          <div className="habit-month-axis"><span>{max}</span><span>0</span></div>
          <div><svg viewBox={`0 0 ${width} 100`} preserveAspectRatio="none">
            {[8, 52, 96].map(line => <line key={line} x1="0" y1={line} x2={width} y2={line} />)}
            <path d={trend} />
            {daily.map(({ day, count }, i) => count !== null &&
              <rect key={day} width="5" height="5" x={(i + .5) * step - 2.5} y={y(count) - 2.5} />)}
          </svg>
          <div className="habit-month-ticks">{daily.map(({ day }, i) => i % 7 === 0 && daily.length - i >= 3 &&
            <span key={day} style={{ left: `${i / daily.length * 100}%` }}>{dateFormat.format(utc(day))}</span>)}</div></div>
        </div>
      </div>
    </>}
  </section>;
}
