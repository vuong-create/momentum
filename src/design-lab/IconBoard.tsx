import NavigationIcon, { MomentumMark } from '../components/NavigationIcon';
import { OrbitGlyph, type OrbitIconName } from './OrbitIcons';
import './icon-board.css';

const items: { name: OrbitIconName; label: string; detail: string; color: string }[] = [
  { name: 'momentum', label: 'Momentum', detail: 'Open orbital frame · No lettermark', color: '#c2b0ef' },
  { name: 'home', label: 'Home', detail: 'H1 · Essential home silhouette', color: '#e4d3b1' },
  { name: 'planner', label: 'Planner', detail: 'Clipped-corner calendar', color: '#b0c6db' },
  { name: 'chinese', label: 'Chinese', detail: 'C1 · Open 中文 characters', color: '#e9949e' },
  { name: 'athletics', label: 'Athletics', detail: 'Barbell · Squared weight plates', color: '#9ebfff' },
  { name: 'cooking', label: 'Cooking', detail: 'K1 · Knife and cutting board', color: '#b9c9a0' },
  { name: 'finance', label: 'Finance', detail: 'Rising graph · Precision arrow', color: '#96cdb4' },
  { name: 'journal', label: 'Library', detail: 'Open book · Angular page geometry', color: '#e2d6bd' },
  { name: 'settings', label: 'Settings', detail: 'Machined gear · Open center', color: '#b5bfce' },
];

export default function IconBoard() {
  return <section className="icon-board" aria-label="Original and Orbit icon comparison">
    <header><div><span>MOMENTUM / ORBIT</span><h2>A sharper visual language.</h2><p>Same meanings. One geometry. Original on the left, proposed on the right.</p></div><span className="icon-board-spec">32 × 32 grid<br />Consistent fine strokes<br />No gradients · No new dependencies</span></header>
    <div className="icon-board-grid">{items.map(item => <article key={item.name} style={{ color: item.color }}>
      <div className="icon-card-title"><h3>{item.label}</h3><span>{String(items.indexOf(item) + 1).padStart(2, '0')}</span></div>
      <div className="icon-comparison"><div><span className="icon-large">{item.name === 'momentum' ? <MomentumMark /> : <NavigationIcon name={item.name} />}</span><small>Original</small></div><span className="icon-compare-arrow" aria-hidden="true">→</span><div><span className="icon-large icon-new"><OrbitGlyph name={item.name} /></span><small>Orbit</small></div></div>
      <footer><p>{item.detail}</p><div aria-label="Proposed icon at 20 and 28 pixels"><OrbitGlyph name={item.name} /><OrbitGlyph name={item.name} /></div></footer>
    </article>)}</div>
    <div className="icon-board-footer"><span>Color remains visible at rest; hover can brighten it.</span><span>Proposal only · Existing app icons are untouched.</span></div>
  </section>;
}
