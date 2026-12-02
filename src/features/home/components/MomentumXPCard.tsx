import type { XPBreakdown } from "../../xp/XPService";
import { MomentumMark } from "../../../components/NavigationIcon";
import PillarIcon from "../../activities/components/PillarIcon";
import "./momentum-xp-card.css";
import { pillarThemes } from "../../../app/theme";

type MomentumXPCardProps = {
  summary: XPBreakdown;
  expanded: boolean;
  onOpen: () => void;
};

export default function MomentumXPCard({ summary, expanded, onOpen }: MomentumXPCardProps) {
  const progression = summary.globalProgression;
  const percentage = Math.max(0, Math.min(100, progression.percentage));

  return <button type="button" className="instrument-xp" aria-label={`Momentum level ${progression.level}. Open progression details.`} aria-expanded={expanded} onClick={onOpen}>
    <span className="instrument-xp-heading"><span>Momentum rank</span><span>{summary.globalTitle}</span></span>
    <span className="instrument-xp-dial" aria-hidden="true"><svg viewBox="0 0 220 220" fill="none"><circle cx="110" cy="110" r="104" stroke="currentColor" strokeDasharray="2 8" opacity=".4" />{Array.from({ length: 60 }, (_, i) => <path key={i} d={`M110 ${i % 5 === 0 ? 12 : 17}V24`} transform={`rotate(${i * 6} 110 110)`} stroke={i / 60 < percentage / 100 ? "#c2b0ef" : "#444"} strokeWidth="2" />)}<circle cx="110" cy="110" r="79" stroke="#444" /><circle cx="110" cy="110" r="79" stroke="#c2b0ef" strokeWidth="2" pathLength="100" strokeDasharray={`${percentage} 100`} transform="rotate(-90 110 110)" /></svg><span className="instrument-xp-center"><MomentumMark /><small>LEVEL</small><strong>{progression.level}</strong></span></span>
    <span className="instrument-xp-values"><span>{progression.xpIntoLevel} / {progression.xpForLevel} XP</span><strong>{Math.round(percentage)}%</strong></span>
    <span className="instrument-xp-segments" aria-hidden="true">{Array.from({ length:24 }, (_, i) => <i key={i} className={i / 24 < percentage / 100 ? "is-filled" : ""} />)}</span>
    <span className="instrument-xp-values"><small>{progression.xpToNextLevel} XP to Level {progression.level + 1}</small><small>Breakdown ↗</small></span>
    <span className="instrument-xp-paths">{summary.contributions.map(item => <span key={item.pillar} title={`${pillarThemes[item.pillar].shortLabel}: ${item.xp} XP`}><PillarIcon pillar={item.pillar} /></span>)}</span>
  </button>;
}
