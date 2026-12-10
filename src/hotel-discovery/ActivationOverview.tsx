import type { AdminArticle } from "./adminArticleProjection";
import type { ActivationOverviewSummary } from "./activationOverviewModel";
import "./activation-overview.css";
import HotelPacing from "./HotelPacing";
import type { HotelPacingSummary } from "./hotelPacingModel";

type Props = {
  summary: ActivationOverviewSummary;
  pacing: HotelPacingSummary;
  onOpenPlan: () => void;
  onPlan: (month: string) => void;
  onMarketplace: (month: string, status: "Available to publishers" | "Interested" | "Assigned") => void;
  onPast: () => void;
  onOpenArticle: (row: AdminArticle) => void;
};

const statuses = [
  { label: "Unassigned", symbol: "–", tone: "unassigned" },
  { label: "Available to publishers", symbol: "+", tone: "available" },
  { label: "Interested", symbol: "●", tone: "interested" },
  { label: "Assigned", symbol: "◆", tone: "claimed" },
  { label: "Published", symbol: "✓", tone: "published" },
] as const;

function utcDate(value: string | undefined): Date | null {
  if (!value?.trim()) return null;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

function dateLabel(value: string | undefined): string {
  const date = utcDate(value);
  return date
    ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(date)
    : "Not recorded";
}

function monthLabel(month: string, fallback: string): string {
  const date = /^\d{4}-\d{2}$/.test(month) ? utcDate(`${month}-01`) : null;
  return date
    ? new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(date)
    : fallback || "Month not recorded";
}

export default function ActivationOverview({ summary, pacing, onOpenPlan, onPlan, onMarketplace, onPast, onOpenArticle }: Props) {
  const { recent } = summary;
  const recentRows = recent.rows.slice(0, 5);
  const hasRange = !!utcDate(recent.start) && !!utcDate(recent.end);

  return (
    <div className="activation-overview">
      <section aria-label="Current and upcoming activations">
        <header className="ao-intro">
          <h2>Activation overview</h2>
          <p>See the schedule, publisher commitments, and recent publications.</p>
        </header>
        <HotelPacing summary={pacing} onOpenPlan={onOpenPlan} />
        <div className="ao-months">
          {summary.months.map((month, index) => {
            const name = monthLabel(month.month, month.label);
            return (
              <article className="ao-month" key={month.month} aria-label={`${name} activations`}>
                <header className="ao-month-heading">
                  <div>
                    <p className="ao-period">{index === 0 ? "This month" : index === 1 ? "Next month" : month.label}</p>
                    <h3>{name}</h3>
                  </div>
                  <button type="button" className="ao-total" onClick={() => onPlan(month.month)} aria-label={`View Plan for ${name}. ${month.total} total activations.`}>
                    <strong>{month.total.toLocaleString("en-US")}</strong>
                    <span>Total activations</span>
                  </button>
                </header>
                <div className="ao-statuses">
                  {statuses.map(status => {
                    const marketStatus = status.label === "Available to publishers" || status.label === "Interested" || status.label === "Assigned" ? status.label : null;
                    const count = month.counts[status.label];
                    return (
                      <button
                        key={status.label}
                        type="button"
                        className="ao-status"
                        onClick={() => marketStatus ? onMarketplace(month.month, marketStatus) : onPlan(month.month)}
                        aria-label={`${status.label}: ${count} for ${name}. Open ${marketStatus ? "Marketplace" : "Plan"}.`}
                      >
                        <span className="ao-status-label"><span className={`ao-status-symbol ao-${status.tone}`} aria-hidden="true">{status.symbol}</span>{status.label}</span>
                        <span className="ao-status-count"><strong>{count.toLocaleString("en-US")}</strong><span className="ao-arrow" aria-hidden="true">→</span></span>
                      </button>
                    );
                  })}
                </div>
                <p className="ao-month-note">{month.total === 0 ? "No activations in this month. " : ""}Each article counts once, even when several topics or publishers are offered.</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="ao-recap" aria-label="Publications in the last 60 days">
        <header className="ao-section-heading">
          <div>
            <h2>Published in the last 60 days</h2>
            <p>{hasRange ? `${dateLabel(recent.start)} – ${dateLabel(recent.end)} · Actual publication dates` : "Actual publication dates · Period not recorded"}</p>
          </div>
          <button type="button" className="ao-link" onClick={onPast}>View Past Activations <span aria-hidden="true">→</span></button>
        </header>
        <dl className="ao-recap-facts">
          <div><dt>Published activations</dt><dd>{recent.total.toLocaleString("en-US")}</dd></div>
          <div><dt>Hotels</dt><dd>{recent.hotelCount.toLocaleString("en-US")}</dd></div>
          <div><dt>Publishers</dt><dd>{recent.publisherCount.toLocaleString("en-US")}</dd></div>
        </dl>
        {recent.undatedCount > 0 && <p className="ao-excluded">{recent.undatedCount.toLocaleString("en-US")} published {recent.undatedCount === 1 ? "activation excluded" : "activations excluded"} from this recap because the actual publication date is not recorded.</p>}
        {recent.total === 0 ? (
          <div className="ao-empty">
            <h3>No publications in this period</h3>
            <p>Publications with a recorded actual publication date in this 60-day period will appear here. Past Activations contains the full history.</p>
          </div>
        ) : (
          <>
            <div className="ao-recent-heading">
              <h4>Recent publications</h4>
              <p>Showing {recentRows.length} of {recent.total.toLocaleString("en-US")}</p>
            </div>
            {recentRows.length > 0 ? <ul className="ao-articles">
              {recentRows.map(row => (
                <li key={row.key} className="ao-article">
                  <div>
                    <strong className="ao-article-hotel">{row.hotel || "Hotel not recorded"}</strong>
                    <p className="ao-article-topic"><span className="ao-article-label">Topic</span>{row.topic || "Not recorded"}</p>
                  </div>
                  <div><span className="ao-article-label">Publisher</span>{row.publisher || "Not recorded"}</div>
                  <div><span className="ao-article-label">Actual publication</span>{utcDate(row.actualDate) ? <time dateTime={row.actualDate}>{dateLabel(row.actualDate)}</time> : "Not recorded"}</div>
                  <button type="button" className="ao-open" onClick={() => onOpenArticle(row)} aria-label={`Open article: ${row.hotel || "Hotel not recorded"}${row.topic ? ` · ${row.topic}` : ""}`}>Open <span className="ao-arrow" aria-hidden="true">→</span></button>
                </li>
              ))}
            </ul> : <div className="ao-empty"><h3>No recent article rows available</h3><p>View Past Activations to review the publication history.</p></div>}
          </>
        )}
      </section>
    </div>
  );
}
