import { useEffect, useState } from 'react';
import type { NavigationIconName } from '../components/NavigationIcon';
import { OrbitNavigationIcon as NavigationIcon, OrbitMark as MomentumMark } from './OrbitIcons';
import './orbit.css';

const pillars: { icon: NavigationIconName; name: string; color: string; level: number }[] = [
  { icon: 'chinese', name: 'Chinese', color: '#e9949e', level: 8 },
  { icon: 'athletics', name: 'Athletics', color: '#9ebfff', level: 14 },
  { icon: 'cooking', name: 'Cooking', color: '#b9c9a0', level: 6 },
  { icon: 'finance', name: 'Finance', color: '#96cdb4', level: 9 },
  { icon: 'journal', name: 'Library', color: '#e2d6bd', level: 11 },
];
const examples = [
  { id: 1, title: 'Read 10 pages', pillar: 4, note: 'Day 2' },
  { id: 2, title: 'Upper A · Chest & back', pillar: 1, note: 'Training block' },
  { id: 3, title: 'Review Chinese vocabulary', pillar: 0, note: 'Habit' },
  { id: 4, title: 'Plan dinner for the week', pillar: 2, note: '' },
  { id: 5, title: 'Review November budget', pillar: 3, note: '' },
  { id: 6, title: 'Go for an evening walk', pillar: 1, note: '' },
  { id: 7, title: 'Write a few lines', pillar: 4, note: '' },
  { id: 8, title: 'Practice listening · 15 min', pillar: 0, note: '' },
];
const quotes = [
  { text: 'Well done is better than well said.', author: 'Benjamin Franklin' },
  { text: 'No act of kindness, no matter how small, is ever wasted.', author: 'Aesop' },
  { text: 'The secret of getting ahead is getting started.', author: 'Traditional saying' },
];

function OrbitClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const hours = String(now.getHours() % 12 || 12).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const elapsed = (now.getMinutes() % 30) * 60 + now.getSeconds();
  const elapsedLabel = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;
  return <section className="orbit-time" aria-label="Current local time">
    <div className="orbit-module-label"><span className="orbit-live-dot" />Local time <span className="orbit-time-date">{new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(now)}</span></div>
    <div className="orbit-time-face"><span>{hours}</span><span className="orbit-colon">:</span><span>{minutes}</span><div><b>{now.getHours() >= 12 ? 'PM' : 'AM'}</b><small>{new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(now)}</small></div></div>
    <div className="orbit-half-hour" role="progressbar" aria-label="Current half hour" aria-valuemin={0} aria-valuemax={1800} aria-valuenow={elapsed} aria-valuetext={`${elapsedLabel} elapsed of 30 minutes`}>
      <div className="orbit-half-hour-fill" style={{ transform: `scaleX(${elapsed / 1800})` }} />
      <div className="orbit-half-hour-ticks" aria-hidden="true">{Array.from({ length: 31 }, (_, i) => <i key={i} className={i % 5 === 0 ? 'major' : ''} />)}</div>
    </div>
    <div className="orbit-scale-labels" aria-hidden="true"><span>{elapsedLabel} elapsed</span><span>30 min · resets at :00 / :30</span></div>
  </section>;
}

function OrbitRank({ earned }: { earned: number }) {
  const [expanded, setExpanded] = useState(false);
  const xp = 340 + earned;
  const fraction = Math.min(xp / 500, 1);
  return <section className="orbit-rank orbit-panel" aria-label="Sample XP progression">
    <div className="orbit-panel-heading"><span>Momentum rank</span><span className="orbit-tag">Explorer</span></div>
    <button className="orbit-rank-button" aria-expanded={expanded} aria-controls="orbit-pillar-levels" aria-label="View sample pillar levels" onClick={() => setExpanded(value => !value)}>
      <div className="orbit-dial">
        <svg className="orbit-dial-svg" viewBox="0 0 220 220" fill="none" aria-hidden="true">
          <circle cx="110" cy="110" r="106" stroke="currentColor" className="orbit-outer-ring" strokeDasharray="2 8" />
          {Array.from({ length: 60 }, (_, i) => <path key={i} d={`M110 ${i % 5 === 0 ? 11 : 16}V23`} transform={`rotate(${i * 6} 110 110)`} className={i / 60 < fraction ? 'orbit-tick-lit' : 'orbit-tick'} />)}
          <circle cx="110" cy="110" r="79" className="orbit-inner-ring" />
          <circle cx="110" cy="110" r="79" pathLength="100" strokeDasharray={`${fraction * 100} 100`} transform="rotate(-90 110 110)" className="orbit-progress-arc" />
          <path d="M110 35v7M110 178v7M35 110h7M178 110h7" stroke="currentColor" />
        </svg>
        <div className="orbit-dial-center"><MomentumMark /><span>LEVEL</span><strong>12</strong></div>
      </div>
      <div className="orbit-xp-numbers"><strong>{xp}<small> / 500 XP</small></strong><span>{Math.round(fraction * 100)}%</span></div>
      <div className="orbit-xp-pixels" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} className={i / 24 < fraction ? 'lit' : ''} />)}</div>
      <div className="orbit-next-level"><span>{Math.max(0, 500 - xp)} XP to level 13</span><span>{expanded ? 'Close −' : 'Breakdown ↗'}</span></div>
    </button>
    <div className="orbit-pillar-miniatures" aria-hidden="true">{pillars.map(pillar => <span key={pillar.icon} style={{ color: pillar.color }}><NavigationIcon name={pillar.icon} /></span>)}</div>
    <div id="orbit-pillar-levels" hidden={!expanded} className="orbit-pillar-levels">{pillars.map(pillar => <div key={pillar.icon}><span style={{ color: pillar.color }}>{pillar.name}</span><span>Level {pillar.level}</span></div>)}</div>
  </section>;
}

export default function OrbitHome({ scale }: { scale: number }) {
  const [tasks, setTasks] = useState(examples);
  const [completed, setCompleted] = useState<number[]>([]);
  const [draft, setDraft] = useState('');
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [savedQuotes, setSavedQuotes] = useState<number[]>([]);
  const [idiomSaved, setIdiomSaved] = useState(false);
  const quote = quotes[quoteIndex];
  const saved = savedQuotes.includes(quoteIndex);
  return <div className="orbit" style={{ zoom: scale }}>
    <header className="orbit-topline"><div className="orbit-wordmark"><MomentumMark /><span>momentum<span className="orbit-wordmark-dot">.</span></span></div><span className="orbit-top-caption">A little further, every day.</span><span className="orbit-environment">Design study / 04</span></header>
    <div className="orbit-workspace">
      <aside className="orbit-dock" aria-label="Navigation appearance sample">
        <span className="orbit-dock-grip" aria-hidden="true">···</span>
        <div className="orbit-dock-item orbit-dock-active" title="Home"><NavigationIcon name="home" /><span>Home</span></div>
        <div className="orbit-dock-item" title="Planner"><NavigationIcon name="planner" /><span>Planner</span></div>
        <div className="orbit-dock-divider" />
        {pillars.map(pillar => <div key={pillar.icon} className="orbit-dock-item" style={{ color: pillar.color }} title={pillar.name}><NavigationIcon name={pillar.icon} /><span>{pillar.name}</span></div>)}
        <div className="orbit-dock-divider" /><div className="orbit-dock-item" title="Settings"><NavigationIcon name="settings" /><span>Settings</span></div>
      </aside>
      <main className="orbit-main">
        <div className="orbit-masthead">
          <OrbitClock />
          <section className="orbit-quote" aria-label="Sample daily quote">
            <div className="orbit-module-label"><span>Perspective</span><div><button aria-label="Previous sample quote" onClick={() => setQuoteIndex(value => (value + quotes.length - 1) % quotes.length)}>←</button><span>0{quoteIndex + 1} / 0{quotes.length}</span><button aria-label="Next sample quote" onClick={() => setQuoteIndex(value => (value + 1) % quotes.length)}>→</button></div></div>
            <blockquote key={quoteIndex}>“{quote.text}”</blockquote>
            <div className="orbit-quote-credit"><cite>— {quote.author}</cite><button aria-pressed={saved} onClick={() => setSavedQuotes(previous => saved ? previous.filter(item => item !== quoteIndex) : [...previous, quoteIndex])}>{saved ? 'Saved ✓' : 'Save +'}</button></div>
          </section>
        </div>
        <div className="orbit-columns">
          <div className="orbit-primary">
            <section className="orbit-tasks orbit-panel">
              <div className="orbit-tasks-heading"><div><span className="orbit-section-index">01 / TODAY</span><h1>To Do</h1></div><span className="orbit-count"><b>{String(tasks.length - completed.length).padStart(2, '0')}</b> remaining</span></div>
              <form className="orbit-add" onSubmit={event => { event.preventDefault(); if (!draft.trim()) return; setTasks(previous => [{ id: Date.now(), title: draft.trim(), pillar: 4, note: 'New' }, ...previous]); setDraft(''); }}>
                <label htmlFor="orbit-task-input">+</label><input id="orbit-task-input" aria-label="Add a sample task" placeholder="Add something to your day…" value={draft} onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }} /><button type="submit">Add <span aria-hidden="true">↵</span></button>
              </form>
              <div className="orbit-task-list">{tasks.map(task => {
                const pillar = pillars[task.pillar];
                const done = completed.includes(task.id);
                return <div key={task.id} className={`orbit-task ${done ? 'orbit-task-done' : ''}`}>
                  <button className="orbit-task-toggle" style={{ color: pillar.color }} aria-label={`${done ? 'Reopen' : 'Complete'} ${task.title}`} aria-pressed={done} onClick={() => setCompleted(previous => done ? previous.filter(id => id !== task.id) : [...previous, task.id])}>{done ? <span>✓</span> : <NavigationIcon name={pillar.icon} />}</button>
                  <span className="orbit-task-name">{task.title}</span>{task.note && <small className="orbit-task-note">{task.note}</small>}<span className="orbit-task-pillar" style={{ color: pillar.color }}>{pillar.name}</span>
                </div>;
              })}</div>
              <footer className="orbit-task-status"><span role="status">{completed.length} completed{completed.length ? ` · +${completed.length * 4} sample XP` : ''}</span><span className="orbit-status-dots" aria-hidden="true">{Array.from({ length: tasks.length }, (_, i) => <i key={i} className={i < completed.length ? 'lit' : ''} />)}</span></footer>
            </section>
            <section className="orbit-week"><div className="orbit-week-heading"><h2>Weekly Progress</h2><span>24 / 35 activities <b>69%</b></span></div><div className="orbit-week-days">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => <div key={day}><div aria-label={`${day}: ${[4, 5, 3, 4, 5, 2, 1][index]} of 5 activities`} className="orbit-week-track">{Array.from({ length: 5 }, (_, step) => <i key={step} className={step < [4, 5, 3, 4, 5, 2, 1][index] ? 'lit' : ''} />)}</div><span>{day}</span></div>)}</div></section>
          </div>
          <aside className="orbit-secondary">
            <OrbitRank earned={completed.length * 4} />
            <section className="orbit-idiom orbit-panel"><div className="orbit-panel-heading"><span>Chinese idiom</span><button aria-pressed={idiomSaved} onClick={() => setIdiomSaved(value => !value)}>{idiomSaved ? 'Saved ✓' : 'Save +'}</button></div><div className="orbit-idiom-glyphs" lang="zh-Hant">{['日', '積', '月', '累'].map(glyph => <span key={glyph}>{glyph}</span>)}</div><span className="orbit-pinyin">rì jī yuè lěi</span><p>Small efforts accumulate over time.</p></section>
          </aside>
        </div>
        <section className="orbit-thoughts"><div><span className="orbit-section-index">02 / REFLECT</span><h2>Thoughts</h2></div><textarea aria-label="Sample thoughts" placeholder="Something worth remembering…" /><span className="orbit-thought-mark" aria-hidden="true">↙</span></section>
        <footer className="orbit-footer"><span>Momentum / Personal operating system</span><span>Sample data · Nothing is saved</span></footer>
      </main>
    </div>
  </div>;
}
