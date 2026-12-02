import { useEffect, useRef, useState, type FormEvent } from 'react';
import { OrbitNavigationIcon } from './OrbitIcons';
import { dateLabel, samplePillars, scheduled, shift, weekdays, weekStart, type SampleHabit } from './plannerSample';

function HabitEditor({ habit, onSave, onCancel }: { habit: SampleHabit; onSave: (habit: SampleHabit) => void; onCancel: () => void }) {
  const [draft, setDraft] = useState(habit);
  const [mode, setMode] = useState(habit.target ? 'flex' : 'fixed');
  const [error, setError] = useState('');
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!draft.title.trim() || !draft.start || (mode === 'fixed' && !draft.days.length)) { setError('Add a name, a start date, and at least one scheduled day.'); return; }
    onSave({ ...draft, title: draft.title.trim(), days: mode === 'flex' ? [] : draft.days, target: mode === 'flex' ? draft.target || 3 : 0 });
  }
  return <form className="orbit-panel op-habit-editor" onSubmit={submit} aria-label="Habit schedule editor">
    <header className="op-section-heading"><h2>Shape your habit</h2><button type="button" onClick={onCancel}>Cancel</button></header>
    <div className="op-editor-fields"><label>Habit name<input autoFocus required value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} /></label><label>Pillar<select value={draft.pillar} onChange={e => setDraft({ ...draft, pillar: e.target.value as SampleHabit['pillar'] })}>{samplePillars.map(p => <option value={p.id} key={p.id}>{p.name}</option>)}</select></label><label>Start date<input type="date" required value={draft.start} onChange={e => setDraft({ ...draft, start: e.target.value })} /></label><label>Frequency<select value={mode} onChange={e => setMode(e.target.value)}><option value="fixed">Specific days</option><option value="flex">Times per week</option></select></label></div>
    {mode === 'fixed' ? <div className="op-day-choices" role="group" aria-label="Habit weekdays">{weekdays.map((day, i) => <button type="button" key={day} aria-pressed={draft.days.includes(i)} onClick={() => setDraft({ ...draft, days: draft.days.includes(i) ? draft.days.filter(d => d !== i) : [...draft.days, i].sort() })}>{day}</button>)}</div> : <label className="op-target">Weekly target<input type="number" min={1} max={7} step={1} required value={draft.target || 3} onChange={e => setDraft({ ...draft, target: Number(e.target.value) })} /> days per week</label>}
    <p className="op-help">{mode === 'fixed' ? 'Scheduled days appear in this sample planner automatically.' : 'Choose your days as you go. “Plan today” adds one task, without duplicates.'} This preview does not modify your real schedules.</p>{error && <p role="alert">{error}</p>}<button className="op-primary" type="submit">Save sample habit</button>
  </form>;
}

export default function OrbitHabits({ today, habits, done, onSave, onToggle, onPlan }: { today: string; habits: SampleHabit[]; done: Record<string, boolean>; onSave: (h: SampleHabit) => void; onToggle: (h: SampleHabit) => void; onPlan: (h: SampleHabit) => void }) {
  const [filter, setFilter] = useState('all');
  const [weeks, setWeeks] = useState(26);
  const [selected, setSelected] = useState(today);
  const [editing, setEditing] = useState<SampleHabit | null>(null);
  const [view, setView] = useState<'rhythm' | 'manage'>('rhythm');
  const mapScroll = useRef<HTMLDivElement>(null);
  useEffect(() => { if (mapScroll.current) mapScroll.current.scrollLeft = mapScroll.current.scrollWidth; }, [weeks, view]);
  const visible = filter === 'all' ? habits : habits.filter(h => h.id === filter);
  const start = shift(weekStart(today), -(weeks - 1) * 7);
  const dates = Array.from({ length: weeks * 7 }, (_, i) => shift(start, i));
  const count = (day: string) => visible.filter(h => done[`${h.id}:${day}`]).length;
  const activeDays = dates.filter(day => day <= today && count(day) > 0).length;
  const completions = dates.filter(day => day <= today).reduce((sum, day) => sum + count(day), 0);
  const weeklyDays = Array.from({ length: 7 }, (_, i) => shift(weekStart(today), i));
  const todayDue = habits.filter(h => scheduled(h, today));
  return <div className="op-habits">
    <div className="op-habits-toolbar"><div className="op-tabs" aria-label="Habit views"><button aria-pressed={view === 'rhythm'} onClick={() => setView('rhythm')}>Rhythm & history</button><button aria-pressed={view === 'manage'} onClick={() => setView('manage')}>Manage habits</button></div><button className="op-primary" onClick={() => setEditing({ id: crypto.randomUUID(), title: '', pillar: 'journal', days: [0, 1, 2, 3, 4, 5, 6], target: 0, start: today })}>+ New habit</button></div>
    {editing && <HabitEditor key={editing.id} habit={editing} onSave={h => { onSave(h); setEditing(null); }} onCancel={() => setEditing(null)} />}
    {view === 'rhythm' && <>
      <div className="op-habit-stats"><div><span>Scheduled today</span><strong>{todayDue.filter(h => done[`${h.id}:${today}`]).length}<small> / {todayDue.length}</small></strong><p>Fixed-day habits</p></div><div><span>Active days</span><strong>{activeDays}</strong><p>Within the displayed range</p></div><div><span>Check-ins</span><strong>{completions}</strong><p>{filter === 'all' ? 'Across all habits' : visible[0]?.title}</p></div></div>
      <section className="orbit-panel op-map" aria-label="Habit activity heatmap"><header className="op-section-heading"><div><span className="orbit-section-index">CONSISTENCY, ONE PIXEL AT A TIME</span><h2>Your activity field</h2></div><div className="op-map-filters"><label>Habit<select aria-label="Habit" value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All habits</option>{habits.map(h => <option key={h.id} value={h.id}>{h.title}</option>)}</select></label><label>Range<select aria-label="Range" value={weeks} onChange={e => { setWeeks(Number(e.target.value)); setSelected(today); }}><option value={12}>12 weeks</option><option value={26}>26 weeks</option></select></label></div></header>
        <div className="op-map-scroll" ref={mapScroll}><div className="op-map-layout"><div className="op-map-axis"><span />{weekdays.map(d => <span key={d}>{d}</span>)}</div><div className="op-pixel-weeks" style={{ gridTemplateColumns: `repeat(${weeks}, 24px)` }}>{Array.from({ length: weeks }, (_, w) => <div className="op-pixel-week" key={w}><span className="op-map-month">{w === 0 || shift(start, w * 7).slice(0, 7) !== shift(start, (w - 1) * 7).slice(0, 7) ? dateLabel(shift(start, w * 7), { month: 'short' }) : ''}</span>{Array.from({ length: 7 }, (_, d) => {
          const day = shift(start, w * 7 + d), n = count(day);
          return <button key={day} data-heat-day={day} data-level={Math.min(n, 4)} disabled={day > today} aria-label={`${dateLabel(day, { month: 'long', day: 'numeric', year: 'numeric' })}: ${n} habit check-ins`} title={`${dateLabel(day)} · ${n} check-ins`} aria-pressed={selected === day} tabIndex={selected === day ? 0 : -1} onClick={() => setSelected(day)} onKeyDown={e => {
            const amount = ({ ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 } as Record<string, number>)[e.key];
            if (!amount) return;
            e.preventDefault(); const next = shift(day, amount);
            if (next < start || next > today) return;
            setSelected(next); e.currentTarget.closest('.op-pixel-weeks')?.querySelector<HTMLButtonElement>(`[data-heat-day="${next}"]`)?.focus();
          }}>{n || ''}</button>;
        })}</div>)}</div></div></div>
        <footer className="op-map-legend"><span>Check-ins per day · Select a pixel for details</span><div>{[0, 1, 2, 3, 4].map(n => <span key={n}><i data-level={n} />{n === 4 ? '4+' : n}</span>)}</div></footer>
        <div className="op-map-detail" aria-live="polite"><strong>{dateLabel(selected, { weekday: 'short', month: 'short', day: 'numeric' })}</strong><span>{visible.filter(h => done[`${h.id}:${selected}`]).map(h => h.title).join(' · ') || 'No check-ins recorded.'}</span></div>
      </section>
    </>}
    <section className="orbit-panel op-habit-list"><header className="op-section-heading"><div><span className="orbit-section-index">{view === 'manage' ? 'SCHEDULES & INTENTIONS' : 'THIS WEEK'}</span><h2>{view === 'manage' ? 'Your habits' : 'Keep your rhythm'}</h2></div><span>{habits.length} active habits</span></header>
      {habits.map(habit => {
        const color = samplePillars.find(p => p.id === habit.pillar)?.color;
        const completed = weeklyDays.filter(d => done[`${habit.id}:${d}`]).length;
        const target = habit.target || weeklyDays.filter(d => scheduled(habit, d)).length;
        const due = today >= habit.start && (scheduled(habit, today) || habit.target > 0);
        return <article className="op-habit-row" key={habit.id}><span className="op-habit-icon" style={{ color }}><OrbitNavigationIcon name={habit.pillar} /></span><div className="op-habit-title"><h3>{habit.title}</h3><p>{habit.target ? `${habit.target} days / week · Flexible` : habit.days.length === 7 ? 'Every day' : habit.days.map(i => weekdays[i]).join(' · ')}</p></div><div className="op-habit-week" aria-label={`${habit.title}: ${completed} of ${target} days this week`}>{weeklyDays.map((day, i) => <span key={day}><small>{weekdays[i].slice(0, 1)}</small><i className={done[`${habit.id}:${day}`] ? 'lit' : ''}>{done[`${habit.id}:${day}`] ? '✓' : scheduled(habit, day) ? '·' : '—'}</i></span>)}</div><span className="op-habit-ratio">{completed}<small>/{target}</small></span><div className="op-habit-actions">{view === 'rhythm' && due && <button aria-label={`${done[`${habit.id}:${today}`] ? 'Reopen' : 'Check in'} ${habit.title}`} aria-pressed={!!done[`${habit.id}:${today}`]} onClick={() => onToggle(habit)}>{done[`${habit.id}:${today}`] ? 'Done ✓' : 'Check in'}</button>}{view === 'rhythm' && habit.target > 0 && <button onClick={() => onPlan(habit)}>Plan today</button>}<button aria-label={`Edit ${habit.title}`} onClick={() => setEditing(habit)}>Edit</button></div></article>;
      })}
      <p className="op-help">Check-ins and Planner tasks share the same sample completion. Flexible habits count distinct days, not repeated clicks.</p>
    </section>
  </div>;
}
