import type { ReactNode } from "react";

type GlassTab<Id extends string> = { id: Id; label: string; mark?: ReactNode; count?: number };

export default function GlassTabs<Id extends string>({ label, className, tabs, value, onChange }: {
  label: string;
  className?: string;
  tabs: readonly GlassTab<Id>[];
  value: Id;
  onChange: (id: Id) => void;
}) {
  return <nav className={`glass-tabs ${className ?? ""}`} aria-label={label}>
    {tabs.map(tab => <button key={tab.id} type="button" className="glass-tab" aria-pressed={value === tab.id} onClick={() => onChange(tab.id)}
      aria-description={tab.count ? `${tab.count} items` : undefined}>
      {tab.mark && <span className="glass-tab-icon" aria-hidden="true">{tab.mark}</span>}
      {tab.label}
      {tab.count !== undefined && tab.count > 0 && <small className="glass-tab-count" aria-hidden="true">{tab.count}</small>}
    </button>)}
  </nav>;
}
