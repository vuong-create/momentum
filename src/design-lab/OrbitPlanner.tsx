import { useState } from 'react';
import { OrbitMark, OrbitNavigationIcon } from './OrbitIcons';
import { dateKey, dateLabel, habitTask, makeHabits, makeHistory, makeTasks, samplePillars, scheduled, shift, weekdays, weekStart, type SampleTask } from './plannerSample';
import OrbitHabits from './OrbitHabits';
import './orbit.css';
import './orbit-planner.css';

export default function OrbitPlanner({ scale }: { scale: number }) {
  const [today] = useState(() => dateKey(new Date()));
  const [habits, setHabits] = useState(() => makeHabits(today));
  const [done, setDone] = useState(() => makeHistory(habits, today));
  const [tasks, setTasks] = useState(() => makeTasks(today));
  const [view, setView] = useState<'week' | 'habits'>('week');
  const [week, setWeek] = useState(() => weekStart(today));
  const [selected, setSelected] = useState(today);
  const [draft, setDraft] = useState('');
  const [pillar, setPillar] = useState(samplePillars[0].id);
  const [notice, setNotice] = useState('');
  const days = Array.from({ length: 7 }, (_, i) => shift(week, i));
  function dayTasks(day: string) {
    const planned = habits.filter(h => scheduled(h, day) || done[`${h.id}:${day}`]).map(h => habitTask(h, day));
    return [...tasks.filter(task => task.date === day), ...planned.filter(task => !tasks.some(t => t.id === task.id))];
  }
  function toggle(task: SampleTask) {
    if (task.date > today) return;
    setDone(previous => ({ ...previous, [task.id]: !previous[task.id] }));
    setNotice(`${task.title} ${done[task.id] ? 'reopened' : 'completed'} · Sample only`);
  }
  function goWeek(amount: number) { const next = shift(week, amount * 7); setWeek(next); setSelected(next); }
  const all = days.flatMap(dayTasks);
  const complete = all.filter(task => done[task.id]).length;
  const diff = Math.round((Date.parse(`${week}T12:00:00Z`) - Date.parse(`${weekStart(today)}T12:00:00Z`)) / 604800000);
  const weekTitle = diff === 0 ? 'This week' : diff === 1 ? 'Next week' : diff === -1 ? 'Last week' : diff === 2 ? '2 weeks ahead' : diff === -2 ? '2 weeks ago' : `${dateLabel(week)} – ${dateLabel(shift(week, 6), { month: 'short', day: 'numeric', year: 'numeric' })}`;
  return <div className="orbit op" style={{ zoom: scale }}>
    <header className="orbit-topline"><div className="orbit-wordmark"><OrbitMark /><span>momentum<span className="orbit-wordmark-dot">.</span></span></div><span className="orbit-top-caption">Intentions into a rhythm.</span><span className="orbit-environment">PLANNER / SAMPLE WORKSPACE</span></header>
    <div className="op-heading"><div><span className="orbit-section-index">YOUR TIME, WITH INTENTION</span><h1>{view === 'week' ? 'Make room for the week.' : 'Small actions. Lasting rhythm.'}</h1></div><nav className="op-tabs" aria-label="Planner workspace"><button aria-pressed={view === 'week'} onClick={() => setView('week')}>Weekly planner</button><button aria-pressed={view === 'habits'} onClick={() => setView('habits')}>Habits <span>{habits.length}</span></button></nav></div>
    {view === 'week' ? <>
      <section className="op-week orbit-panel" aria-label="Weekly planner preview">
        <header className="op-week-heading"><div><span className="orbit-section-index">{dateLabel(week, { month: 'long', year: 'numeric' }).toUpperCase()}</span><h2>{weekTitle}</h2><p>{dateLabel(week)} — {dateLabel(shift(week, 6))} · Sunday to Saturday</p></div><div className="op-week-tools"><button aria-label="Previous week" onClick={() => goWeek(-1)}>←</button><button onClick={() => { setWeek(weekStart(today)); setSelected(today); }}>Today</button><button aria-label="Next week" onClick={() => goWeek(1)}>→</button></div></header>
        <div className="op-week-progress"><span>{complete} / {all.length} complete</span><div aria-label="Weekly completion" role="progressbar" aria-valuemin={0} aria-valuemax={all.length || 1} aria-valuenow={complete}>{Array.from({ length: 28 }, (_, i) => <i key={i} className={i < (all.length ? complete / all.length * 28 : 0) ? 'lit' : ''} />)}</div><b>{all.length ? Math.round(complete / all.length * 100) : 0}%</b></div>
        <div className="op-days-scroll"><div className="op-days">{days.map((day, index) => {
          const items = dayTasks(day);
          return <button key={day} className={`op-day ${day === today ? 'op-today' : ''}`} aria-pressed={selected === day} aria-label={`Open ${dateLabel(day, { weekday: 'long', month: 'long', day: 'numeric' })}`} onClick={() => setSelected(day)}>
            <span className="op-day-label">{weekdays[index]} {day === today && <small>TODAY</small>}</span><strong>{Number(day.slice(-2))}</strong><span className="op-day-count">{items.filter(t => done[t.id]).length}/{items.length} done</span>
            <span className="op-day-tasks">{items.slice(0, 3).map(task => <span key={task.id} className={done[task.id] ? 'op-finished' : ''}><i style={{ background: samplePillars.find(p => p.id === task.pillar)?.color }} />{task.title}</span>)}{items.length > 3 && <small>+{items.length - 3} more</small>}{items.length === 0 && <small>Room to breathe</small>}</span>
          </button>;
        })}</div></div>
      </section>
      <div className="op-lower"><section className="orbit-panel op-agenda"><header className="op-section-heading"><div><span className="orbit-section-index">DAY DETAILS</span><h2>{dateLabel(selected, { weekday: 'long', month: 'short', day: 'numeric' })}</h2></div><span>{dayTasks(selected).length} activities</span></header>
        <form className="op-composer" onSubmit={event => { event.preventDefault(); if (!draft.trim()) return; setTasks(previous => [{ id: crypto.randomUUID(), title: draft.trim(), pillar, date: selected, source: 'Task' }, ...previous]); setDraft(''); setNotice(`Added to ${dateLabel(selected)} · Sample only`); }}>
          <input aria-label="New planner task" placeholder="Add something to this day…" required value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && e.nativeEvent.isComposing) e.preventDefault(); }} />
          <select aria-label="Task pillar" value={pillar} onChange={e => setPillar(e.target.value as typeof pillar)}>{samplePillars.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select><button type="submit">Add ↵</button>
        </form>
        <div className="op-agenda-list">{dayTasks(selected).map(task => <div key={task.id} className={`op-task ${done[task.id] ? 'op-finished' : ''}`}><button className="op-check" disabled={selected > today} aria-label={`${done[task.id] ? 'Reopen' : 'Complete'} ${task.title}`} aria-pressed={!!done[task.id]} onClick={() => toggle(task)} style={{ color: samplePillars.find(p => p.id === task.pillar)?.color }}>{done[task.id] ? '✓' : <OrbitNavigationIcon name={task.pillar} />}</button><span>{task.title}<small>{task.source}</small></span>{task.habitId && <button className="op-text-button" onClick={() => setView('habits')}>Habit ↗</button>}</div>)}</div>
        {!dayTasks(selected).length && <p className="op-empty">A clear day. Add a task above when you’re ready.</p>}{selected > today && <p className="op-help">Future activities can be planned now and completed on their day.</p>}
      </section><aside className="orbit-panel op-rhythm"><span className="orbit-section-index">THE REPEATABLE THINGS</span><h2>Your rhythm</h2><p>Habits live in your day, not in another checklist.</p>{habits.map(habit => <div className="op-rhythm-row" key={habit.id}><span>{habit.title}<small>{habit.target ? `${habit.target} days per week · Flexible` : habit.days.length === 7 ? 'Every day' : habit.days.map(i => weekdays[i]).join(' · ')}</small></span><span className="op-mini-pixels" aria-label={`${days.filter(d => done[`${habit.id}:${d}`]).length} days completed this week`}>{days.map(d => <i key={d} className={done[`${habit.id}:${d}`] ? 'lit' : ''} />)}</span></div>)}<button className="op-primary" onClick={() => setView('habits')}>Open Habits & heatmaps ↗</button></aside></div>
      <details className="op-ledger orbit-panel"><summary>All tasks <span>Sample week · {all.length} entries</span></summary>{all.map(task => <div key={task.id}><span>{dateLabel(task.date)}</span><span>{task.title}</span><span>{done[task.id] ? 'Complete' : 'Planned'}</span></div>)}</details>
    </> : <OrbitHabits today={today} habits={habits} done={done} onSave={habit => { setHabits(previous => previous.some(h => h.id === habit.id) ? previous.map(h => h.id === habit.id ? habit : h) : [...previous, habit]); setNotice('Habit saved · Sample only'); }} onToggle={habit => toggle(habitTask(habit, today))} onPlan={habit => { const task = habitTask(habit, today); setTasks(previous => previous.some(t => t.id === task.id) ? previous : [task, ...previous]); setWeek(weekStart(today)); setSelected(today); setView('week'); setNotice('Habit scheduled for today · Sample only'); }} />}
    <footer className="op-footer"><span role="status">{notice || 'Interactive design preview · Sample data only'}</span><span>Nothing is saved or synced</span></footer>
  </div>;
}
