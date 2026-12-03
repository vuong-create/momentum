import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { formatMoney } from "../services/financeCalculations";

type Segment = { id: string; label: string; amount: number; color?: string };

export default function FinanceSpendingMix({ segments, balancesHidden }: { segments: Segment[]; balancesHidden: boolean }) {
  const tooltipId = useId();
  const wrapper = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<{ id: string; position: number } | null>(null);
  const segment = active && segments.find((item) => item.id === active.id);
  const tooltipVisible = Boolean(segment);

  useEffect(() => {
    if (!tooltipVisible) return;
    function dismissOnEscape(event: KeyboardEvent) { if (event.key === "Escape") setActive(null); }
    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !wrapper.current?.contains(event.target)) setActive(null);
    }
    document.addEventListener("keydown", dismissOnEscape);
    document.addEventListener("pointerdown", dismissOutside);
    return () => {
      document.removeEventListener("keydown", dismissOnEscape);
      document.removeEventListener("pointerdown", dismissOutside);
    };
  }, [tooltipVisible]);

  function show(item: Segment, target: HTMLButtonElement) {
    const track = target.parentElement?.getBoundingClientRect();
    const bounds = target.getBoundingClientRect();
    if (!track?.width) return;
    setActive({ id: item.id, position: (bounds.left + bounds.width / 2 - track.left) / track.width * 100 });
  }

  return <div ref={wrapper} className="finance-mix-interaction" onPointerLeave={(event) => { if (event.pointerType === "mouse") setActive(null); }}>
    <div className="finance-spending-mix" role="group" aria-label="Spending mix"
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setActive(null); }}>
      {segments.map((item) => <button
        key={item.id}
        type="button"
        aria-label={item.label}
        aria-describedby={segment?.id === item.id ? tooltipId : undefined}
        style={{ flexGrow: item.amount, "--mix-segment-color": item.color ?? "#858585" } as CSSProperties}
        onPointerEnter={(event) => { if (event.pointerType === "mouse") show(item, event.currentTarget); }}
        onFocus={(event) => show(item, event.currentTarget)}
        onClick={(event) => show(item, event.currentTarget)}
      />)}
    </div>
    {active && segment && <div id={tooltipId} role="tooltip" className="finance-mix-tooltip" style={{ "--mix-anchor": `${active.position}%` } as CSSProperties}>
      <strong>{segment.label}</strong>
      {!balancesHidden && <span>{formatMoney(segment.amount)} spent</span>}
    </div>}
  </div>;
}
