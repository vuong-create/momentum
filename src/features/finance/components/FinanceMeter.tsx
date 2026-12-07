export default function FinanceMeter({ percentage, color, className = "", as: Track = "span" }: {
  percentage: number;
  color?: string;
  className?: string;
  as?: "span" | "i";
}) {
  const scale = Math.min(100, Math.max(0, Number.isFinite(percentage) ? percentage : 0)) / 100;
  return <Track className={`finance-pixel-track ${className}`} aria-hidden="true">
    <span className="finance-pixel-grid">
      <span className="finance-pixel-fill" style={{ transform: `scaleX(${scale})`, backgroundColor: color }} />
    </span>
  </Track>;
}
