import { useEffect, useId, useRef, useState } from "react";
import { findHabitIcon, habitIconCategories, searchHabitIcons, suggestedHabitIcons, type HabitIconEntry } from "./habitIconCatalog";
import { recentHabitIcons } from "./habitIconRecents";
import HabitIcon from "./HabitIcon";
import "./habit-icon-picker.css";

export default function HabitIconPicker({ value, title, category, onChoose, onClose }: {
  value?: string | null; title: string; category: string; onChoose: (id: string | null) => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [draft, setDraft] = useState<string | null>(value ?? null);
  const [recents] = useState(recentHabitIcons);
  const current = findHabitIcon(draft);
  const suggestions = suggestedHabitIcons(title, category);
  const recentlyUsed = recents.flatMap(id => findHabitIcon(id) ?? []);
  const results = searchHabitIcons(query, filter);
  const browsing = !query.trim() && !filter;
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    search.current?.focus();
    return () => element?.close();
  }, []);

  function tiles(icons: HabitIconEntry[]) {
    return <div className="habit-icon-grid">{icons.map(({ id, label, glyph: Icon }) =>
      <button key={id} type="button" aria-pressed={current?.id === id} title={label} onClick={() => setDraft(id)}>
        <Icon size={21} strokeWidth={1.8} aria-hidden="true" focusable="false" /><span>{label}</span>
      </button>)}</div>;
  }

  return <dialog className="habit-icon-dialog" ref={dialog} aria-labelledby={titleId} onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="habit-icon-dialog-layout">
      <header><div><small>PROGRESS / HABITS</small><h2 id={titleId}>Choose a habit icon</h2></div>
        <button type="button" className="glass-button" onClick={onClose}>Cancel</button>
      </header>
      <div className="habit-icon-filters">
        <label>Search icons<input ref={search} type="search" placeholder="Try gym, reading, water…" value={query}
          onChange={e => setQuery(e.target.value)} onKeyDown={event => { if (event.key === "Enter" && !event.nativeEvent.isComposing) event.preventDefault(); }} /></label>
        <label>Icon category<select value={filter} onChange={e => setFilter(e.target.value)}><option value="">All categories</option>
          {habitIconCategories.map(name => <option key={name}>{name}</option>)}
        </select></label>
      </div>
      <div className="habit-icon-results">
        {browsing && suggestions.length > 0 && <section><h3>Suggested for this habit</h3>{tiles(suggestions)}</section>}
        {browsing && recentlyUsed.length > 0 && <section><h3>Recently used</h3>{tiles(recentlyUsed)}</section>}
        <section><h3>{browsing ? "All icons" : "Matching icons"} <small role="status">{results.length}</small></h3>
          {results.length ? tiles(results) : <p>No matching icons. Try a broader word or choose All categories.</p>}
        </section>
      </div>
      <footer>
        <div className="habit-icon-preview">
          <span className="habit-icon-preview-circle" aria-hidden="true"><HabitIcon id={draft} /></span>
          <span className="habit-icon-preview-circle is-done" aria-hidden="true"><HabitIcon id={draft} /></span>
          <div><strong>{current?.label ?? "No icon"}</strong><small>Ready / Done</small></div>
        </div>
        <div className="habit-controls">
          <button type="button" aria-pressed={draft === null} onClick={() => setDraft(null)}>No icon</button>
          <button type="button" className="habit-primary" onClick={() => onChoose(draft)}>Use icon</button>
        </div>
      </footer>
    </div>
  </dialog>;
}
