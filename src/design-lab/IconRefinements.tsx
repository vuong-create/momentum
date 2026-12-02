import { OrbitGlyph, type OrbitIconName } from './OrbitIcons';
import './icon-refinements.css';

const choices = [
  { id: 'H1', title: 'Essential home', detail: 'One clean silhouette. No extra roof lines.', color: '#e4d3b1' },
  { id: 'H2', title: 'Threshold', detail: 'An open doorway with architectural corners.', color: '#e4d3b1' },
  { id: 'H3', title: 'Home base', detail: 'A familiar roof with a grounded, solid shape.', color: '#e4d3b1' },
  { id: 'C1', title: 'Open characters', detail: 'Wider, balanced 中文. Nothing around them.', color: '#e9949e' },
  { id: 'C2', title: 'Character tiles', detail: 'Two distinct tiles, like the idiom module.', color: '#e9949e' },
  { id: 'C3', title: 'Corner frame', detail: '中文 inside a minimal instrument frame.', color: '#e9949e' },
  { id: 'K1', title: 'Knife + board', detail: 'Preparation, craft, and precise geometry.', color: '#b9c9a0' },
  { id: 'K2', title: 'Serving dish', detail: 'A simple cloche: meals, not just cooking.', color: '#b9c9a0' },
  { id: 'K3', title: 'Steam bowl', detail: 'Warm, simple, and easy to recognize.', color: '#b9c9a0' },
];
const approved: { name: OrbitIconName; label: string; color: string }[] = [
  { name: 'momentum', label: 'Momentum', color: '#c2b0ef' },
  { name: 'planner', label: 'Planner', color: '#b0c6db' },
  { name: 'athletics', label: 'Athletics', color: '#9ebfff' },
  { name: 'finance', label: 'Finance', color: '#96cdb4' },
  { name: 'journal', label: 'Library', color: '#e2d6bd' },
  { name: 'settings', label: 'Settings', color: '#b5bfce' },
];

function Characters() {
  return <path d="M3 12h10v8H3v-8ZM8 8v16M18 11h11M23 8l1 2M19.5 13c1.3 4.7 4.6 8.3 9.5 11M27 13c-1.5 5-5 8.7-10 11" />;
}

export function RefinementGlyph({ id }: { id: string }) {
  return <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {id === 'H1' && <path d="m5 13 11-9 11 9v13h-8v-8h-6v8H5V13Z" />}
    {id === 'H2' && <><path d="m4 14 12-10 12 10M7 16v11h6V15h6v12h6V16" /><path d="M11 27h10" strokeOpacity=".5" /></>}
    {id === 'H3' && <><path d="m4 13 12-9 12 9-3 2v12H7V15l-3-2Z" fill="currentColor" fillOpacity=".16" /><path d="M13 27V17h6v10" /><path d="M5 13h22" strokeOpacity=".5" /></>}
    {id === 'C1' && <g strokeWidth="1.65"><Characters /></g>}
    {id === 'C2' && <><rect x="1.5" y="5" width="13" height="23" rx="2" strokeWidth="1.15" /><rect x="17.5" y="5" width="13" height="23" rx="2" strokeWidth="1.15" /><g strokeWidth="1.5"><path d="M4.5 13h7v7h-7v-7ZM8 9v15M20 12h8M24 9v3M21 14c1 4 3 7 7 10M27 14c-1 4-3 7-7 10" /></g></>}
    {id === 'C3' && <><path d="M1 10V5h7M24 5h7v5M1 22v5h7M24 27h7v-5" strokeWidth="1.2" /><g transform="translate(2.4 2.4) scale(.85)" strokeWidth="1.8"><Characters /></g></>}
    {id === 'K1' && <><path d="M6 16v11h21V16M6 16h4" /><path d="M4 5h17v7H11C7 12 4 9 4 5ZM21 5h7v5h-7" fill="currentColor" fillOpacity=".1" /><path d="M10 21h13" strokeOpacity=".5" /><circle cx="25" cy="7.5" r=".7" fill="currentColor" stroke="none" /></>}
    {id === 'K2' && <><path d="M5 23a11 11 0 0 1 22 0H5ZM3 27h26M14 8h4M16 8v4" /><path d="M10 19a7 7 0 0 1 4-3" strokeOpacity=".65" /></>}
    {id === 'K3' && <><path d="M4 15h24c-1 7-5 11-12 11S5 22 4 15ZM12 29h8M7 19h18" /><path d="M11 4c-3 3 3 4 0 7M20 4c-3 3 3 4 0 7" /></>}
  </svg>;
}

export default function IconRefinements() {
  return <section className="icon-refinements" aria-label="Home Chinese and Cooking options">
    <header><span>ORBIT / ICON STUDY 02</span><h2>Three symbols. New directions.</h2><p>Choose one from each row. Large previews above; actual-size checks below.</p></header>
    <div className="refinement-grid">{choices.map(choice => <article key={choice.id} style={{ color: choice.color }}>
      <div className="refinement-title"><strong>{choice.id}</strong><h3>{choice.title}</h3></div>
      <div className="refinement-large"><RefinementGlyph id={choice.id} /></div>
      <footer><p>{choice.detail}</p><div><span><RefinementGlyph id={choice.id} />20px</span><span><RefinementGlyph id={choice.id} />28px</span></div></footer>
    </article>)}</div>
    <section className="approved-icons" aria-label="Six approved icons unchanged"><div><strong>Already approved</strong><span>These stay exactly as they are.</span></div>{approved.map(item => <div key={item.name} style={{ color: item.color }}><OrbitGlyph name={item.name} /><span>{item.label}</span></div>)}</section>
  </section>;
}
