import { summarizeHabits } from "./habitAnalytics";
import { weekdayNames, type HabitView } from "./habitAtlas";
import { offset } from "./habitService";

const dateLabel = (day: string) => new Date(day + "T12:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" });

export default function ProgressAnalytics({ views, today, weeks, onInspect }: {
  views: HabitView[]; today: string; weeks: number; onInspect: (day?: string) => void;
}) {
  const { totals, previous, weekly, weekdays, pairs, options, loggedHabits } = summarizeHabits(views, today, weeks);
  const eligible = weekdays.map((entry, day) => ({ ...entry, day })).filter(entry => entry.due >= 4)
    .sort((a, b) => b.rate! - a.rate!);
  const best = eligible[0];
  const comparison = totals.due >= 5 && previous.due >= 5 ? totals.rate! - previous.rate! : null;
  return <>
    <div className="habit-metrics habit-surface">
      {[["Check-ins", totals.logged], ["Scheduled done", `${totals.onSchedule} / ${totals.due}`],
        ["Consistency", totals.rate === null ? "—" : `${totals.rate}%`],
        ["Habits logged", loggedHabits]]
        .map(([label, value]) => <div key={label}><small>{label}</small><strong className="font-pixel">{value}</strong></div>)}
    </div>
    <div className="habit-analytics-grid">
      <section className="habit-surface habit-analytic">
        <small>01 / CONSISTENCY</small><h2 className="app-section-title">Week by week</h2>
        <p>{comparison === null ? "Each bar shows scheduled check-ins completed. Unfinished habits today aren’t counted as missed."
          : comparison === 0 ? "Consistency is unchanged from the previous period."
          : `Consistency is ${Math.abs(comparison)} percentage points ${comparison > 0 ? "higher" : "lower"} than the previous period.`}</p>
        <div className="habit-week-bars">
          {weekly.map(({ date, onSchedule, due, rate }, index) => <button type="button" key={date}
            title={`${dateLabel(date)} · ${onSchedule}/${due} scheduled`}
            aria-label={`Week of ${dateLabel(date)}: ${onSchedule} of ${due} scheduled; view check-ins`}
            onClick={() => onInspect(offset(date, 6) <= today ? offset(date, 6) : today)}>
            <span className="habit-bar-column" data-empty={rate === null} aria-hidden="true">
              {rate !== null && <i style={{ height: `${rate}%` }} />}
            </span>
            <small>{weekly.length <= 12 || index % 4 === 0 ? dateLabel(date) : ""}</small>
          </button>)}
        </div>
      </section>
      <section className="habit-surface habit-analytic">
        <small>02 / RHYTHM</small><h2 className="app-section-title">Weekday patterns</h2>
        <p>{best && eligible.length > 1 && best.rate !== eligible.at(-1)?.rate ? `${weekdayNames[best.day]} leads: ${best.onSchedule} of ${best.due} scheduled check-ins completed.` : "Compare completed check-ins against scheduled ones for each weekday."}</p>
        <div className="habit-weekday-chart">{weekdays.map(({ due, rate, onSchedule }, i) =>
          <div key={i} style={{ background: `color-mix(in srgb, var(--habit-accent) ${Math.round((rate ?? 0) * .5)}%, #171717)` }}>
            <span>{weekdayNames[i]}</span><b>{due ? `${onSchedule}/${due}` : "—"}</b>
          </div>)}</div>
      </section>
      <section className="habit-surface habit-analytic">
        <small>03 / AMOUNT</small><h2 className="app-section-title">Check-in options</h2>
        <p>Which options you log most often. Plain checkmarks aren’t included.</p>
        {options.length ? <div className="habit-option-chart">{options.map(({ habit, options: counts }) => <div key={habit.id}>
          <strong>{habit.title}</strong>{counts.map(([option, count]) => <div className="habit-option-bar" key={option}>
            <span>{option}</span><div aria-hidden="true"><i style={{ width: `${100 * count / counts[0][1]}%` }} /></div><b>{count}</b>
          </div>)}</div>)}</div> : <p className="habit-empty">Log a habit with options to see its breakdown here.</p>}
      </section>
      <section className="habit-surface habit-analytic">
        <small>04 / PAIRINGS</small><h2 className="app-section-title">Habits logged together</h2>
        <p>Same-day check-ins show overlap, not cause and effect.</p>
        {pairs.length ? <ul className="habit-pairs">{pairs.map(({ first, second, together, sample }, index) => <li key={index}>
          <strong>{first} + {second}</strong><span>Logged together on {together} of {sample} {first} days</span>
          <div aria-hidden="true">{Array.from({ length: 12 }, (_, step) => <i key={step} data-filled={step < Math.round(together / sample * 12)} />)}</div>
        </li>)}</ul> : <p className="habit-empty">Pairings appear once each habit has at least five check-ins and they overlap on three or more days.</p>}
        <button className="habit-subtle" type="button" onClick={() => onInspect()}>Explore the heatmaps ↗</button>
      </section>
    </div>
  </>;
}
