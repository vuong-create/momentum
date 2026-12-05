import type { CheckIn } from "./habitAtlas";

export default function HabitCheckIn({ title, options, entry, busy, onChange }: {
  title: string; options?: string[]; entry?: CheckIn; busy: boolean; onChange: (entry: CheckIn | null) => void;
}) {
  if (!options?.length && !entry?.option) return <button type="button" className="habit-check-toggle" aria-label={title}
    aria-pressed={!!entry} disabled={busy} onClick={() => onChange(entry ? null : {})}>
    <span aria-hidden="true">{entry ? "✓" : ""}</span><small>{entry ? "Done" : "Check off"}</small>
  </button>;
  return <div role="group" aria-label={title + " check-in options"} className="habit-check-options">
    {entry && (!entry.option || !options?.includes(entry.option)) && <span className="habit-logged-label">{entry.option ?? "Done"}</span>}
    {options?.map(option => <button type="button" key={option} aria-pressed={entry?.option === option}
      disabled={busy} onClick={() => onChange({ option })}>{option}</button>)}
    {entry && <button type="button" className="habit-subtle" disabled={busy} onClick={() => onChange(null)}>Undo</button>}
  </div>;
}
