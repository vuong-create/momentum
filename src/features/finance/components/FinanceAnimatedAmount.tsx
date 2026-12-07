import { useEffect, useRef, useState } from "react";
import useExperience from "../../../experience/useExperience";
import { formatMoney } from "../services/financeCalculations";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
const durationMs = 360;

export default function FinanceAnimatedAmount({ amount, hidden, className = "" }: {
  amount: number; hidden: boolean; className?: string;
}) {
  const motion = useExperience().motionEnabled && !hidden;
  const [display, setDisplay] = useState(amount);
  const shown = useRef(amount);
  useEffect(() => {
    let frame = 0;
    const from = shown.current;
    const started = performance.now();
    function tick(now: number) {
      const fraction = motion ? Math.max(0, Math.min(1, (now - started) / durationMs)) : 1;
      const next = fraction === 1 ? amount : from + (amount - from) * (1 - (1 - fraction) ** 3);
      shown.current = next;
      setDisplay(next);
      if (fraction < 1) frame = requestAnimationFrame(tick);
    }
    if (from !== amount || !motion) frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [amount, motion]);
  return <strong className={`finance-balance-value finance-animated-amount ${className}`}>
    <span aria-hidden="true">{money.format(motion ? display : amount)}</span>
    {!hidden && <span className="sr-only">{formatMoney(amount)}</span>}
  </strong>;
}
