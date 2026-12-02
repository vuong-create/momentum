import { useState } from 'react';
import NavigationIcon, { MomentumMark, type NavigationIconName } from '../components/NavigationIcon';
import '@fontsource/geist';
import '@fontsource/cormorant-garamond/400-italic.css';
import '../styles/fonts.css';
import './preview.css';
import OrbitHome from './OrbitHome';
import OrbitPlanner from './OrbitPlanner';
import OrbitFinance from './OrbitFinance';
import OrbitAthletics from './OrbitAthletics';
import IconBoard from './IconBoard';
import IconRefinements from './IconRefinements';
import { OrbitIconContext } from './orbitIconContext';

const directions = [
  { id: 'a', name: 'Precision', description: 'A focused workspace. Slim navigation, restrained surfaces, and a task list that leads.' },
  { id: 'b', name: 'Editorial', description: 'A calmer composition. Horizontal navigation, warm charcoal, and more breathing room around the same compact tasks.' },
  { id: 'c', name: 'Instrument', description: 'A sharper personal console. Pixel readouts, structured panels, and a stronger sense of progression.' },
  { id: 'd', name: 'Orbit', description: 'A complete recomposition: dotted canvas, floating dock, temporal display, and an orbital progression instrument.' },
] as const;
type Direction = typeof directions[number]['id'];
const navigation: { name: NavigationIconName; label: string; color: string }[] = [
  { name: 'home', label: 'Home', color: '#d8c69e' },
  { name: 'planner', label: 'Planner', color: '#a9c2ce' },
  { name: 'chinese', label: 'Chinese', color: '#ec8991' },
  { name: 'athletics', label: 'Athletics', color: '#8ebcff' },
  { name: 'cooking', label: 'Cooking', color: '#b7c99a' },
  { name: 'finance', label: 'Finance', color: '#8dc8ad' },
  { name: 'journal', label: 'Library', color: '#e2d6bb' },
];
const initialTasks = [
  { title: 'Read 10 pages', pillar: 'journal', detail: 'Day 2' },
  { title: 'Upper A · Chest & back', pillar: 'athletics', detail: 'Training block' },
  { title: 'Review Chinese vocabulary', pillar: 'chinese', detail: 'Habit' },
  { title: 'Plan dinner for the week', pillar: 'cooking', detail: '' },
  { title: 'Review November budget', pillar: 'finance', detail: '' },
  { title: 'Go for an evening walk', pillar: 'athletics', detail: '' },
  { title: 'Write a few lines', pillar: 'journal', detail: '' },
  { title: 'Practice listening · 15 min', pillar: 'chinese', detail: '' },
];

export default function DesignLab() {
  const requested = new URLSearchParams(location.search).get('concept');
  const [direction, setDirection] = useState<Direction>(requested === 'a' || requested === 'b' || requested === 'c' ? requested : 'd');
  const [scale, setScale] = useState(1.25);
  const [page, setPage] = useState<'home' | 'planner' | 'finance' | 'athletics'>(() => { const value = new URLSearchParams(location.search).get('page'); return value === 'planner' || value === 'finance' || value === 'athletics' ? value : 'home'; });
  const [customIcons, setCustomIcons] = useState(true);
  const [showIcons, setShowIcons] = useState(false);
  const [showRefinements, setShowRefinements] = useState(false);
  const [completed, setCompleted] = useState<number[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  const [tasks, setTasks] = useState(initialTasks);
  const [draft, setDraft] = useState('');
  const selected = directions.find(item => item.id === direction)!;
  function toggleSave(key: string) { setSaved(previous => previous.includes(key) ? previous.filter(item => item !== key) : [...previous, key]); }
  const xp = <section className="xp-panel" aria-label="Sample level progress">
    <div className="xp-identity"><MomentumMark /><div><span className="eyebrow">Momentum rank</span><strong><small>LV</small> 12 <span>Explorer</span></strong></div></div>
    <div className="xp-track"><span>340 / 500 XP</span><span>68%</span><progress value="340" max="500" aria-label="Level progress" /></div>
    <p>160 XP to your next level <span aria-hidden="true">↗</span></p>
  </section>;
  return <div className="lab">
    <header className="lab-controls">
      <div><b>Momentum / Design Lab</b><small>TEST · Sample data only · Nothing is saved</small></div>
      <div className="concept-switch" aria-label="Design direction">{directions.map(item => <button key={item.id} aria-pressed={direction === item.id} onClick={() => setDirection(item.id)}>{item.id.toUpperCase()} <span>{item.name}</span></button>)}</div>
      <label>Preview size <select value={scale} onChange={event => setScale(Number(event.target.value))}><option value={1}>100%</option><option value={1.25}>125%</option></select></label>
      <a href="/">Exit lab ↗</a>
    </header>
    <div className="lab-description"><strong>{selected.name}</strong><p>{selected.description}</p><small>Try checking a task, adding one, or saving a quote. Navigation icons are visual samples.</small></div>
    {direction === 'd' && <>
      <nav className="icon-controls" aria-label="Preview page"><span>Explore Orbit</span><button aria-pressed={page === 'home'} onClick={() => setPage('home')}>Home preview</button><button aria-pressed={page === 'planner'} onClick={() => setPage('planner')}>Planner + Habits preview</button><button aria-pressed={page === 'finance'} onClick={() => setPage('finance')}>Finance preview</button><button aria-pressed={page === 'athletics'} onClick={() => setPage('athletics')}>Athletics preview</button></nav>
      <div className="icon-controls"><span>Preview icon set</span><button aria-pressed={!customIcons} onClick={() => setCustomIcons(false)}>Original icons</button><button aria-pressed={customIcons} onClick={() => setCustomIcons(true)}>Orbit icons</button><button aria-expanded={showIcons} aria-controls="icon-comparison-panel" onClick={() => setShowIcons(value => !value)}>{showIcons ? 'Hide comparison' : 'Compare icon sets'}</button></div>
      <div id="icon-comparison-panel" hidden={!showIcons}><IconBoard /></div>
      <div className="icon-controls"><button aria-expanded={showRefinements} aria-controls="icon-refinements-panel" onClick={() => setShowRefinements(value => !value)}>{showRefinements ? 'Hide new options' : 'Explore Home, Chinese & Cooking'}</button></div>
      <div id="icon-refinements-panel" hidden={!showRefinements}><IconRefinements /></div>
    </>}
    {direction === 'd' ? <OrbitIconContext.Provider value={customIcons}>{page === 'home' ? <OrbitHome scale={scale} /> : page === 'planner' ? <OrbitPlanner scale={scale} /> : page === 'finance' ? <OrbitFinance scale={scale} /> : <OrbitAthletics scale={scale} />}</OrbitIconContext.Provider> : <div className={`concept concept-${direction}`} style={{ zoom: scale }}>
      <aside className="concept-nav" aria-label="Navigation appearance sample">
        <div className="brand"><MomentumMark /><strong>momentum</strong></div>
        <div className="nav-items">{navigation.map(item => <div key={item.name} className={`nav-item ${item.name === 'home' ? 'active' : ''}`} style={{ color: item.color }} title={item.label}><NavigationIcon name={item.name} /><span>{item.label}</span></div>)}</div>
        <div className="nav-settings" title="Settings"><NavigationIcon name="settings" /><span>Settings</span></div>
      </aside>
      <main className="concept-main">
        <header className="day-header">
          <div><span className="eyebrow">Saturday / Your day, at a glance</span><h1>November 28<span className="date-dot">.</span></h1></div>
          <div className="clock"><span className="eyebrow">Local time</span><strong>01:32 <small>PM</small></strong></div>
        </header>
        <div className="home-composition">
          <section className="tasks-panel">
            <div className="section-heading"><h2>To Do</h2><span>{tasks.length - completed.length} remaining <i>/</i> Today</span></div>
            <form className="task-add" onSubmit={event => { event.preventDefault(); if (!draft.trim()) return; setTasks(previous => [...previous, { title: draft.trim(), pillar: 'journal', detail: 'New' }]); setDraft(''); }}>
              <span aria-hidden="true">+</span><input aria-label="Add a sample task" value={draft} onChange={event => setDraft(event.target.value)} placeholder="What would you like to do today?" /><button type="submit">Add <span aria-hidden="true">↵</span></button>
            </form>
            <div className="task-list">{tasks.map((task, index) => {
              const pillar = navigation.find(item => item.name === task.pillar)!;
              const done = completed.includes(index);
              return <div key={index} className={`task-row ${done ? 'is-complete' : ''}`}>
                <button className="task-check" style={{ color: pillar.color }} aria-label={`${done ? 'Reopen' : 'Complete'} ${task.title}`} aria-pressed={done} onClick={() => setCompleted(previous => done ? previous.filter(item => item !== index) : [...previous, index])}>{done ? <span>✓</span> : <NavigationIcon name={pillar.name} />}</button>
                <span className="task-title">{task.title}</span><small className="task-detail">{task.detail}</small><span className="task-pillar" style={{ color: pillar.color }}>{pillar.label}</span>
              </div>;
            })}</div>
            <footer className="task-footer"><span>{completed.length} completed</span><span>Small steps. Real progress.</span></footer>
          </section>
          <aside className="day-companion">
            {xp}
            <section className="reflection"><span className="eyebrow">A thought to keep</span><blockquote>“Well done is better than well said.”</blockquote><div className="reflection-footer"><cite>Benjamin Franklin</cite><button aria-pressed={saved.includes('quote')} onClick={() => toggleSave('quote')}>{saved.includes('quote') ? 'Saved ✓' : 'Save +'}</button></div></section>
            <section className="idiom"><div><span className="eyebrow">Chinese idiom</span><button aria-pressed={saved.includes('idiom')} onClick={() => toggleSave('idiom')}>{saved.includes('idiom') ? 'Saved ✓' : 'Save +'}</button></div><strong lang="zh-Hant">日積月累</strong><span>rì jī yuè lěi</span><p>Small efforts accumulate over time.</p></section>
          </aside>
          <section className="week-panel"><div className="section-heading"><h2>Weekly Progress</h2><span>24 / 35 activities</span></div><div className="week-grid">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => <div key={day} className={index === 6 ? 'today' : ''}><div className="week-segments" aria-label={`${day}: ${[4, 5, 3, 4, 5, 2, 1][index]} of 5 activities`}>{Array.from({ length: 5 }, (_, step) => <i key={step} className={step < [4, 5, 3, 4, 5, 2, 1][index] ? 'filled' : ''} />)}</div><span>{day}</span><small>{22 + index}</small></div>)}</div></section>
          <section className="thoughts-panel"><div className="section-heading"><h2>Thoughts</h2><span>Just for this preview</span></div><textarea aria-label="Sample thoughts" placeholder="Leave a thought from today…" /></section>
        </div>
        <footer className="concept-footer"><span>Personal operating system</span><span>Make room for what matters.</span></footer>
      </main>
    </div>}
  </div>;
}

