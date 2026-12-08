import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { ChartNoAxesColumnIncreasing, Route, X } from "lucide-react";
import GlassTabs from "../../../components/GlassTabs";
import SegmentedProgress from "../../../components/SegmentedProgress";
import PillarIcon from "../../activities/components/PillarIcon";

import { pillarThemes } from "../../../app/theme";
import type { Pillar, XPEvent } from "../../../database/db";
import { getXPBreakdown } from "../XPService";
import MomentumJourney from "./MomentumJourney";

import "./xp-breakdown-modal.css";

type XPBreakdownModalProps = {
  events: XPEvent[];
  open: boolean;
  onClose: () => void;
};

function getPillarLabel(pillar: Pillar) {
  return pillar === "core" ? "Core" : pillarThemes[pillar].label;
}

function formatEventDate(value: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const day = new Date(`${value}T00:00:00Z`);
    if (Number.isNaN(day.getTime())) return value;
    return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(day);
  }
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export default function XPBreakdownModal({
  events,
  open,
  onClose,
}: XPBreakdownModalProps) {
  const [selectedPillar, setSelectedPillar] = useState<Pillar | "all">("all");
  const [view, setView] = useState<"progress" | "journey">("progress");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const summary = useMemo(() => getXPBreakdown(events), [events]);

  const visibleEvents = useMemo(
    () =>
      summary.recentEvents
        .filter((event) =>
          selectedPillar === "all"
            ? true
            : event.scope !== "momentum" && event.pillar === selectedPillar
        )
        .slice(0, 8),
    [selectedPillar, summary.recentEvents]
  );

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    const opener = document.activeElement;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;

  const target = document.querySelector(".experience-root") ?? document.body;
  const { globalProgression } = summary;

  return createPortal(
    <dialog
      ref={dialogRef}
      className="xp-breakdown-modal"
      aria-labelledby="xp-breakdown-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="xp-breakdown-shell">
        <div className="xp-breakdown-top">
          <header className="xp-breakdown-header">
            <div>
              <span className="text-label">Momentum progression</span>
              <h2 id="xp-breakdown-title" className="font-pixel">
                Your Momentum
              </h2>
            </div>

            <button
              type="button"
              className="glass-button glass-button-compact xp-breakdown-close"
              onClick={onClose}
              aria-label="Close"
            >
              <X size={17} aria-hidden="true" />
            </button>
          </header>

          <GlassTabs className="xp-breakdown-tabs" label="Momentum progression views" value={view}
            tabs={[
              { id: "progress", label: "Progress", mark: <ChartNoAxesColumnIncreasing /> },
              { id: "journey", label: "Journey", mark: <Route /> },
            ]} onChange={setView} />
        </div>

        <div className="xp-breakdown-content" key={view}>
          {view === "progress" ? (
            <>
              <div className="xp-global-card">
                <div className="xp-global-level">
                  <span>Momentum level</span>
                  <strong className="font-pixel">{globalProgression.level}</strong>
                  <small>{summary.globalTitle}</small>
                </div>

                <div className="xp-global-progress">
                  <div className="xp-global-progress-copy">
                    <div>
                      <strong>{summary.totalXP.toLocaleString()} XP</strong>
                      <span>Lifetime XP</span>
                    </div>
                    <small>{globalProgression.xpToNextLevel} XP to Level {globalProgression.level + 1}</small>
                  </div>

                  <SegmentedProgress className="xp-progress-track" value={globalProgression.percentage} segments={24} label="Progress to next Momentum level" />

                  <div className="xp-contribution-heading">
                    <span className="xp-stat-label">Lifetime contribution</span>
                    {summary.momentumOnlyXP > 0 && <small>{summary.momentumOnlyXP} bonus XP</small>}
                  </div>

                  <div className="xp-contribution-bar" role="img" aria-label={summary.totalXP > 0
                    ? [...summary.contributions.filter(({ xp }) => xp > 0).map(({ pillar, xp }) => `${getPillarLabel(pillar)}: ${xp} XP`),
                      ...(summary.momentumOnlyXP > 0 ? [`Momentum bonuses: ${summary.momentumOnlyXP} XP`] : [])].join(", ")
                    : "No XP contributions yet"}>
                    {summary.contributions.map((contribution) => (
                      contribution.xp > 0 && (
                        <span
                          key={contribution.pillar}
                          className={pillarThemes[contribution.pillar].className}
                          style={{ width: `${contribution.percentage}%` }}
                          title={`${getPillarLabel(contribution.pillar)}: ${contribution.xp} XP`}
                        />
                      )
                    ))}
                    {summary.momentumOnlyXP > 0 && (
                      <span
                        className="xp-contribution-bonus"
                        style={{ width: `${(summary.momentumOnlyXP / summary.totalXP) * 100}%` }}
                        title={`Momentum bonuses: ${summary.momentumOnlyXP} XP`}
                      />
                    )}
                  </div>
                </div>
              </div>

              <div className="xp-pillar-heading">
                <div>
                  <h3>Pillar levels</h3>
                </div>
                <small>Select a pillar to filter history</small>
              </div>

              <div className="xp-pillar-grid">
                {summary.contributions.map((contribution) => {
                  const theme = pillarThemes[contribution.pillar];
                  const isSelected = selectedPillar === contribution.pillar;

                  return (
                    <button
                      type="button"
                      key={contribution.pillar}
                      className={[
                        "xp-pillar-card",
                        theme.className,
                      ].filter(Boolean).join(" ")}
                      onClick={() => setSelectedPillar(isSelected ? "all" : contribution.pillar)}
                      aria-pressed={isSelected}
                    >
                      <span className="xp-pillar-mark" aria-hidden="true"><PillarIcon pillar={contribution.pillar} /></span>
                      <span className="xp-pillar-copy">
                        <strong>{getPillarLabel(contribution.pillar)}</strong>
                        <small>{contribution.xp} XP · {contribution.eventCount} {contribution.eventCount === 1 ? "activity" : "activities"}</small>
                      </span>
                      <span className="xp-pillar-level">Lv {contribution.progression.level}</span>
                      <span className="xp-pillar-track" aria-hidden="true" style={{ "--xp-fill": `${contribution.progression.percentage}%` } as CSSProperties} />
                    </button>
                  );
                })}
              </div>

              <section className="xp-history">
                <header>
                  <div>
                    <h3>Recent XP</h3>
                    <p>{selectedPillar === "all" ? "All Momentum activity" : getPillarLabel(selectedPillar)}</p>
                  </div>
                  {selectedPillar !== "all" && (
                    <button type="button" className="glass-button glass-button-compact" onClick={() => setSelectedPillar("all")}>Show all</button>
                  )}
                </header>

                <div className="xp-history-list">
                  {visibleEvents.length === 0 ? (
                    <div className="xp-history-empty">
                      <strong>No XP here yet.</strong>
                      <span>Meaningful completed activities will appear here.</span>
                    </div>
                  ) : (
                    visibleEvents.map((event) => {
                      const eventPillar = event.scope === "momentum" || !event.pillar
                        ? null
                        : event.pillar;

                      return (
                        <article key={event.id ?? `${event.source}-${event.date}`}>
                          <span className={eventPillar ? pillarThemes[eventPillar].className : "xp-history-momentum"} aria-hidden="true">
                            <PillarIcon pillar={eventPillar ?? "core"} />
                          </span>
                          <div>
                            <strong>{event.description || "Momentum activity"}</strong>
                            <small>{eventPillar ? getPillarLabel(eventPillar) : "Momentum bonus"} · {formatEventDate(event.date)}</small>
                          </div>
                          <b>+{event.amount} XP</b>
                        </article>
                      );
                    })
                  )}
                </div>
              </section>
            </>
          ) : <MomentumJourney />}
        </div>
      </div>
    </dialog>,
    target
  );
}
