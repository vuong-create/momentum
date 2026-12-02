import { useState } from 'react';
import { OrbitMark } from './OrbitIcons';
import './orbit.css';
import './orbit-athletics.css';

type Session = { id: number; day: number; title: string; kind: string; done: boolean; exercises: string };
const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const seed: Session[] = [
  { id: 1, day: 1, title: 'Sand volleyball', kind: 'Volleyball', done: true, exercises: 'Court session · Quality movement and play' },
  { id: 2, day: 2, title: 'Upper A', kind: 'Strength', done: false, exercises: 'Incline chest machine · 2 × 8\nLat pulldown · 2 × 8\nChest fly · 2 × 8\nCable bicep curl · 2 × 8' },
  { id: 3, day: 3, title: 'Lower A', kind: 'Strength', done: false, exercises: 'Pogo circuit · Quality first\nBack squat · 2 × 8\nBulgarian split squat · 2 × 8\nStanding calf raise · 2 × 8' },
  { id: 4, day: 4, title: 'Upper B', kind: 'Strength', done: false, exercises: 'Machine overhead press · 2 × 8\nHorizontal lat pull · 2 × 8\nMachine chest press · 2 × 8\nRear delt fly · 2 × 8' },
  { id: 5, day: 5, title: 'Lower B', kind: 'Strength', done: false, exercises: 'Pogo circuit · Quality first\nBarbell hip thrust · 2 × 8\nRomanian deadlift · 2 × 8\nTibialis raise · 2 × 8' },
];
function dateFor(day: number) { return new Date(2026, 10, 29 + day, 12); }
function dateLabel(day: number) { return dateFor(day).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); }

export default function OrbitAthletics({ scale }: { scale: number }) {
  const [view, setView] = useState<'current' | 'edit'>('current');
  const [sessions, setSessions] = useState(seed);
  const [draft, setDraft] = useState(seed);
  const [selected, setSelected] = useState<number | null>(2);
  const [notice, setNotice] = useState('Sample block only · Your real Planner is unchanged.');
  const [removed, setRemoved] = useState<Session | null>(null);
  const items = view === 'current' ? sessions : draft;
  const active = items.find(s => s.id === selected);
  const complete = sessions.filter(s => s.done).length;
  function update(id: number, patch: Partial<Session>) {
    const change = (list: Session[]) => list.map(s => s.id === id ? { ...s, ...patch } : s);
    if (view === 'current') setSessions(change); else setDraft(change);
  }
  function move(id: number, day: number) {
    if (!items.some(s => s.id === id) || day < 0 || day > 6) return;
    update(id, { day }); setSelected(id);
    setNotice(`Sample session moved to ${dateLabel(day)}. Real task and completion dates are unchanged.`);
  }
  function selectView(next: 'current' | 'edit') {
    if (next === 'edit' && view !== 'edit') setDraft(sessions.map(s => ({ ...s })));
    setView(next); setRemoved(null);
  }
  return <div className="orbit oa" style={{ zoom: scale }}>
    <header className="orbit-topline"><div className="orbit-wordmark"><OrbitMark /><span>momentum<span className="orbit-wordmark-dot">.</span></span></div><span className="orbit-top-caption">Show up. Build steadily.</span><span className="orbit-environment">ATHLETICS / SAMPLE WORKSPACE</span></header>
    <header className="oa-heading"><div><span className="orbit-section-index">TRAINING / IN PRACTICE</span><h1>Athletics<span>.</span></h1></div><div className="oa-tally"><strong>{complete}<small> / {sessions.length}</small></strong><span>sessions completed this week</span></div></header>
    <nav className="oa-tabs" aria-label="Athletics preview sections"><button aria-pressed={view === 'current'} onClick={() => selectView('current')}>Current Block</button><button aria-pressed={view === 'edit'} onClick={() => selectView('edit')}>Build / Edit Block</button></nav>
    <section className="orbit-panel oa-block">
      <header className="oa-block-heading"><div><span className="orbit-section-index">DEMO BLOCK · NOV 29 – DEC 5, 2026</span><h2>Strength & court</h2><p>{view === 'current' ? 'A week that moves with you. Drag a session, or open it to choose a day.' : 'Arrange the sample week. Apply when ready; your real training plan is never changed.'}</p></div><span className="oa-phase">WEEK 01 / BASELINE</span></header>
      <div className="oa-week-progress" aria-label={`${complete} of ${sessions.length} sample sessions complete`}>{sessions.map(s => <i key={s.id} className={s.done ? 'is-done' : ''} />)}</div>
      {complete === sessions.length && sessions.length > 0 && <p className="oa-week-complete" role="status">Week complete ✓ Every planned session finished.</p>}
      <div className="oa-week" aria-label="Sunday through Saturday sample schedule">{days.map((day, index) => <section key={day} className="oa-day" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); move(Number(e.dataTransfer.getData('text/plain')), index); }}>
        <header><span>{day}</span><time dateTime={`2026-${index < 2 ? '11' : '12'}-${String(index < 2 ? 29 + index : index - 1).padStart(2, '0')}`}>{dateLabel(index)}</time></header>
        <div className="oa-day-items">{items.filter(s => s.day === index).map(s => <button key={s.id} className={`oa-session ${s.done ? 'is-done' : ''}`} draggable onDragStart={e => e.dataTransfer.setData('text/plain', String(s.id))} aria-pressed={selected === s.id} onClick={() => setSelected(s.id)}><span className="oa-kind">{s.kind}</span><strong>{s.title}</strong><small>{s.done ? 'Completed ✓' : 'Planned'}</small></button>)}{!items.some(s => s.day === index) && <span className="oa-rest">Open day<span>Room to recover</span></span>}</div>
      </section>)}</div>
    </section>
    <div className="oa-detail-grid"><section className="orbit-panel oa-detail" aria-label="Selected session">
      {active ? <><header><div><span className="orbit-section-index">{dateLabel(active.day)} / SESSION DETAILS</span><h2>{active.title}</h2></div><span className="oa-phase">{active.done ? 'COMPLETED' : 'PLANNED'}</span></header>
        <div className="oa-detail-controls"><label>Session day<select aria-label="Session day" value={active.day} onChange={e => move(active.id, Number(e.target.value))}>{days.map((day, i) => <option key={day} value={i}>{day} · {dateLabel(i)}</option>)}</select></label>{view === 'current' && <button className="oa-primary" onClick={() => update(active.id, { done: !active.done })}>{active.done ? 'Reopen session' : 'Mark complete'}</button>}</div>
        {view === 'edit' ? <div className="oa-editor"><label>Session name<input aria-label="Session name" value={active.title} onChange={e => update(active.id, { title: e.target.value })} /></label><label>Activity type<select value={active.kind} onChange={e => update(active.id, { kind: e.target.value })}><option>Strength</option><option>Athletic</option><option>Volleyball</option><option>Recovery</option></select></label><label className="oa-exercises">Exercises & notes<textarea rows={6} value={active.exercises} onChange={e => update(active.id, { exercises: e.target.value })} /></label></div> : <ol className="oa-exercise-list">{active.exercises.split('\n').filter(Boolean).map((exercise, i) => <li key={i}><span>{String(i + 1).padStart(2, '0')}</span>{exercise}</li>)}</ol>}
        <footer><span>Keep moves within this sample week.</span><button onClick={() => { setRemoved(active); if (view === 'current') setSessions(list => list.filter(s => s.id !== active.id)); else setDraft(list => list.filter(s => s.id !== active.id)); setSelected(null); setNotice('Sample session removed. Undo is available.'); }}>Remove session</button></footer></> : <><h2>Select a session</h2><p>Choose a card above to see its plan or move it to another day.</p></>}
    </section><aside className="orbit-panel oa-actions"><span className="orbit-section-index">MAKE ROOM FOR REAL LIFE</span><h2>Add a session</h2><p>A workout, volleyball or another activity. Sample additions stay inside this week.</p><form onSubmit={e => { e.preventDefault(); const data = new FormData(e.currentTarget); const title = String(data.get('title')).trim(); if (!title) return; const session = { id: Date.now(), title, day: Number(data.get('day')), kind: String(data.get('kind')), done: false, exercises: 'Add your session notes in Build / Edit Block.' }; if (view === 'current') setSessions(list => [...list, session]); else setDraft(list => [...list, session]); setSelected(session.id); e.currentTarget.reset(); setNotice('Sample session added. Nothing was added to Planner.'); }}><label>Name<input aria-label="Name" name="title" required placeholder="Evening volleyball" /></label><div className="oa-form-pair"><label>Day<select name="day" defaultValue="6">{days.map((day, i) => <option key={day} value={i}>{day}</option>)}</select></label><label>Type<select name="kind"><option>Strength</option><option>Volleyball</option><option>Athletic</option><option>Recovery</option></select></label></div><button type="submit">+ Add sample session</button></form></aside></div>
    {view === 'edit' && <footer className="oa-apply"><span>Editing: Strength & court · Sample draft</span><button className="oa-primary" onClick={() => { if (draft.some(s => !s.title.trim())) { setNotice('Give every session a name before applying.'); return; } setSessions(draft.map(s => ({ ...s }))); setView('current'); setRemoved(null); setNotice('Sample changes applied. Your real block and Planner are unchanged.'); }}>Apply sample changes</button><button onClick={() => { setView('current'); setRemoved(null); setNotice('Draft discarded.'); }}>Discard draft</button></footer>}
    <footer className="oa-footer"><span role="status">{notice}</span>{removed && <button onClick={() => { if (view === 'current') setSessions(list => [...list, removed]); else setDraft(list => [...list, removed]); setSelected(removed.id); setRemoved(null); setNotice('Sample session restored.'); }}>Undo removal</button>}<span>No real data · Nothing saved</span></footer>
  </div>;
}
