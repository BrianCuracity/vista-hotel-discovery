import type { CoverageHistory, HotelHistory } from "./contentModel";
import { coveredLabel, publicationDateLabel } from "./contentModel";

export function CoverageNotice({ history, hotelId, compact = false, reminder = false }: {
  history: CoverageHistory; hotelId: string; compact?: boolean; reminder?: boolean;
}) {
  if (!history.available) return compact ? null : <p className="hd-history-unavailable" role="status">Coverage history unavailable in this browser preview. Previous coverage cannot be checked.</p>;
  const entry: HotelHistory | undefined = history.byHotel[hotelId];
  if (!entry?.published.length && !entry?.active.length) return null;
  return <div className={`hd-coverage${compact ? " hd-coverage-compact" : ""}${reminder ? " hd-coverage-reminder" : ""}`}>
    {reminder && entry.published.length > 0 && <p>Previously covered. You can still continue with a new angle; this reminder does not change your piece.</p>}
    <div className="hd-coverage-labels">
      {entry.published.length > 0 && <span className="hd-coverage-badge" title={`Most recent publication: ${publicationDateLabel(entry.published[0].date)}`}>{coveredLabel(entry.published[0].date)}</span>}
      {entry.active.length > 0 && <span className="hd-active-badge">In an active piece</span>}
    </div>
    <span className="hd-coverage-scope">Browser-local publisher history · not a complete archive</span>
    <details className="hd-coverage-details">
      <summary>View {entry.published.length ? "coverage" : "active piece"} history</summary>
      <div className="hd-coverage-history">
        <p>Browser-local prototype history for the current publisher only; not a complete cross-device archive. Article details are publisher-entered, not independently verified.</p>
        {entry.published.length > 0 && <ul>{entry.published.map((piece) => <li key={piece.projectId}>
          <strong>{piece.title}</strong><span>{piece.type} · <time dateTime={piece.date}>{publicationDateLabel(piece.date)}</time></span>
          <a href={piece.url} target="_blank" rel="noopener noreferrer">Read article ↗</a>
        </li>)}</ul>}
        {entry.active.length > 0 && <ul>{entry.active.map((piece) => <li key={piece.projectId}>
          <strong>{piece.title}</strong><span>In an active piece · not published coverage</span>
          <a href={`/content/${encodeURIComponent(piece.projectId)}`}>View project ↗</a>
        </li>)}</ul>}
      </div>
    </details>
  </div>;
}

export function CoverageFilter({ checked, onChange, unavailable }: {
  checked: boolean; onChange: (checked: boolean) => void; unavailable: boolean;
}) {
  return <div className="hd-history-filters">
    <div className="hd-history-filter-options">
      <label className="hd-coverage-filter"><input type="checkbox" checked={checked} disabled={unavailable} onChange={(event) => onChange(event.target.checked)} /> <span>Hide hotels in active or published content</span></label>
    </div>
    <p className="hd-filter-explanation">Hides hotels in drafting pieces and published articles, including earlier local commitments. Uncommitted gathering ideas are not included.</p>
    {unavailable && <p className="hd-filter-unavailable">Publisher history is unavailable, so this filter cannot be applied.</p>}
  </div>;
}
