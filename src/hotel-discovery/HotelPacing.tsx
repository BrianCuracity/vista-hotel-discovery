import { useId, useMemo } from "react";
import type { HotelPacingRow, HotelPacingSummary, PacingStatus } from "./hotelPacingModel";
import "./hotel-pacing.css";

type Props = {
  summary: HotelPacingSummary;
  onOpenPlan: () => void;
};

const statuses: { id: PacingStatus; label: string; tone: string; marker: string }[] = [
  { id: "on-pace", label: "On pace", tone: "hp-on-pace", marker: "●" },
  { id: "behind", label: "Behind", tone: "hp-behind", marker: "■" },
  { id: "watch", label: "Watch", tone: "hp-watch", marker: "▲" },
  { id: "fully-scheduled", label: "Fully scheduled", tone: "hp-scheduled", marker: "◆" },
];

function dateLabel(value: string): string {
  if (!value) return "Not recorded";
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime())
    ? "Not recorded"
    : new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(date);
}

function percentage(count: number, total: number): string {
  return total ? `${Math.round((count / total) * 100)}%` : "—";
}

export default function HotelPacing({ summary, onOpenPlan }: Props) {
  const chartDescriptionId = useId();
  const classifiedRows = useMemo(
    () => summary.hotels.filter((row): row is HotelPacingRow & { status: PacingStatus } => row.status !== "review"),
    [summary.hotels],
  );
  const reviewRows = useMemo(() => summary.hotels.filter(row => row.status === "review"), [summary.hotels]);
  const counts = useMemo(() => Object.fromEntries(statuses.map(status => [
    status.id,
    classifiedRows.filter(row => row.status === status.id).length,
  ])) as Record<PacingStatus, number>, [classifiedRows]);
  const total = classifiedRows.length;
  const circumference = 2 * Math.PI * 34;
  let offset = 0;

  return (
    <section className="hotel-pacing" aria-labelledby="hp-title">
      <header className="hp-heading">
        <div>
          <h2 id="hp-title">Hotel pacing</h2>
          <p>Annual contracted article commitments as of {dateLabel(summary.today)}.</p>
        </div>
        <button
          type="button"
          className="hp-list-toggle"
          onClick={onOpenPlan}
        >
          View hotel list
          <span aria-hidden="true">→</span>
        </button>
      </header>

      <div className="hp-overview">
        <div className="hp-chart-wrap">
          <svg className="hp-donut" viewBox="0 0 88 88" role="img" aria-labelledby={`${chartDescriptionId}-title ${chartDescriptionId}-desc`}>
            <title id={`${chartDescriptionId}-title`}>Hotel pacing breakdown</title>
            <desc id={`${chartDescriptionId}-desc`}>
              {total
                ? statuses.map(status => `${status.label}: ${counts[status.id]} (${percentage(counts[status.id], total)})`).join(". ")
                : "No hotels are currently classified for pacing."}
              {` ${reviewRows.length} ${reviewRows.length === 1 ? "hotel requires" : "hotels require"} review and is excluded.`}
            </desc>
            <circle className="hp-donut-track" cx="44" cy="44" r="34" />
            {total > 0 && statuses.map(status => {
              const count = counts[status.id];
              const segmentOffset = offset;
              offset += count / total * circumference;
              if (!count) return null;
              return (
                <circle
                  key={status.id}
                  className={`hp-donut-segment ${status.tone}`}
                  cx="44"
                  cy="44"
                  r="34"
                  strokeDasharray={`${count / total * circumference} ${circumference}`}
                  strokeDashoffset={-segmentOffset}
                />
              );
            })}
          </svg>
          <p className="hp-chart-total"><strong>{total}</strong> hotels</p>
        </div>

        <div className="hp-legend" aria-label="Hotel pacing by status">
          {statuses.map(status => {
            const count = counts[status.id];
            return (
              <div
                key={status.id}
                className={`hp-legend-item ${status.tone}`}
              >
                <span className="hp-marker" aria-hidden="true">{status.marker}</span>
                <span className="hp-legend-label">{status.label}</span>
                <strong>{count || <span className="hp-zero" aria-label="zero">—</span>}</strong>
                <span className="hp-percent">{count ? percentage(count, total) : ""}</span>
              </div>
            );
          })}
        </div>
      </div>

      {reviewRows.length > 0 && <div className="hp-review">
        <p>
          <strong>{reviewRows.length || <span className="hp-zero" aria-label="zero">—</span>} {reviewRows.length === 1 ? "hotel needs" : "hotels need"} review</strong>
          <span>Excluded from pacing totals.</span>
        </p>
        {reviewRows.length > 0 && (
          <button
            type="button"
            className="hp-review-button"
            onClick={onOpenPlan}
          >
            Review in Plan →
          </button>
        )}
      </div>}
      {total === 0 && <p className="hp-empty-summary">No hotels with classifiable active contracts match the current filters.</p>}

      <details className="hp-rules">
        <summary>Pacing rules</summary>
        <ul>
          <li><strong>Fully scheduled:</strong> all contracted articles are committed; they are not necessarily delivered.</li>
          <li><strong>On pace:</strong> assigned or published meets the proportional elapsed-year target, rounded down.</li>
          <li><strong>Watch:</strong> one article short. <strong>Behind:</strong> two or more short.</li>
          <li>Future assignments count. Bonus articles are excluded; pacing tracks contracted tier allocation only.</li>
          <li>Publisher and search select hotels, but each hotel’s count includes commitments across all publishers.</li>
        </ul>
      </details>

    </section>
  );
}
