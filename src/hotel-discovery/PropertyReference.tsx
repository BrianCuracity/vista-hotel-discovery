import { buildFactSheet, factSourceIds, getPropertyReference, practicalFacts, referenceNotes, referenceSources, type ReferenceOpportunity } from "./propertyReference";
import { factTextParts } from "./factEmphasis";

function CategoryIcon({ label }: { label: string }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (label) {
    case "Property Profile":
      return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M4 20V7l8-4 8 4v13M8 20v-5h8v5M8 9h.01M12 9h.01M16 9h.01M8 12h.01M16 12h.01" /></svg>;
    case "Rooms & Suites":
      return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M3 19v-8m0 4h18v4M5 15V9h6a3 3 0 0 1 3 3v3m0-2h4a3 3 0 0 1 3 3" /></svg>;
    case "Restaurants & Bars":
      return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M7 3v7m-3-7v4a3 3 0 0 0 6 0V3M7 10v11m10-18v18m0-18c3 2 4 5 4 8h-4" /></svg>;
    case "Amenities & Experiences":
      return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M12 3v4m0 10v4M3 12h4m10 0h4M5.6 5.6l2.8 2.8m7.2 7.2 2.8 2.8m0-12.8-2.8 2.8m-7.2 7.2-2.8 2.8" /><circle cx="12" cy="12" r="4" /></svg>;
    case "Location & Attractions":
      return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2.3" /></svg>;
    case "Seasonality & Pricing":
      return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M4 19V5m0 14h17M7 15l4-4 3 2 6-7" /><path d="M16 6h4v4" /></svg>;
    default:
      return null;
  }
}

export default function PropertyReference({ item }: { item: ReferenceOpportunity }) {
  const hotelId = item.id.split(":")[0] ?? "";
  const topicId = item.topicId;
  const reference = getPropertyReference(hotelId);
  const facts = practicalFacts(reference);
  const sources = referenceSources(item);

  const factSheet = buildFactSheet(item);
  const fileName = `${hotelId}-${topicId}-fact-sheet.txt`
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/-+/g, "-");

  return (
    <div className="co-reference">
      <div className="co-reference__layout">
        <section className="co-reference__section co-reference__at-a-glance" aria-labelledby="co-reference-facts-title">
          <header className="co-reference__heading">
            <div>
              <p className="co-reference__eyebrow">Property reference</p>
              <h2 id="co-reference-facts-title">At a glance</h2>
            </div>
            <p className="co-reference__intro">Factual property context for your draft. Confirm time-sensitive information before publication.</p>
          </header>

          <dl className="co-reference__facts">
            {facts.map((fact, index) => {
              const factSources = factSourceIds(fact)
                .map(sourceId => sources.find(source => source.id === sourceId))
                .flatMap(source => source ? [source] : []);
              const sourceTitles = factSources.map(source => source.title);
              const isMultiSource = factSources.length > 1;
              const sourceHref = isMultiSource ? "#co-reference-sources-title" : factSources[0]?.url;
              const sourceLabel = `Sources for ${fact.label}: ${sourceTitles.join("; ")}`;
              const multiline = fact.label === "Property Profile" || fact.label === "Seasonality & Pricing";
              return (
                <div className={`co-reference__fact${fact.label === "Property Profile" ? " co-reference__fact--profile" : ""}`} key={`${fact.label}-${index}`}>
                  <dt>
                    <span className="co-reference__fact-icon"><CategoryIcon label={fact.label} /></span>
                    <span>{fact.label}</span>
                  </dt>
                  <dd className={multiline ? "co-reference__fact-value co-reference__fact-value--multiline" : "co-reference__fact-value"}>
                    {factTextParts(fact).map((part, index) => part.emphasized ? <strong key={index}>{part.text}</strong> : part.text)}
                  </dd>
                  {factSources.length ? (
                    <dd className="co-reference__fact-source">
                      <a
                        href={sourceHref}
                        {...(!isMultiSource ? { target: "_blank", rel: "noreferrer" } : {})}
                        aria-label={sourceLabel}
                        title={sourceTitles.join("; ")}
                      >
                        Source
                      </a>
                    </dd>
                  ) : null}
                </div>
              );
            })}
          </dl>
          <p className="co-reference__note">{referenceNotes.compilation}</p>
        </section>

        <aside className="co-reference__sidebar" aria-label="Writer resources and hotel contact">
          <section className="co-reference__section co-reference__assets" aria-labelledby="co-reference-assets-title">
            <div className="co-reference__asset-intro">
              <p className="co-reference__eyebrow">Writer resources</p>
              <h2 id="co-reference-assets-title">Asset Pack</h2>
            </div>
            <div className="co-reference__resource-list" aria-label="Property resources">
              {reference.assets?.pressKit ? (
                <a className="co-reference__resource-row" href={reference.assets.pressKit} target="_blank" rel="noreferrer">
                  <span className="co-reference__resource-label">Press Kit</span>
                  <span className="co-reference__resource-status">Open <span aria-hidden="true">↗</span></span>
                </a>
              ) : (
                <button className="co-reference__resource-row" type="button" disabled>
                  <span className="co-reference__resource-label">Press Kit</span>
                  <span className="co-reference__resource-status">Unavailable</span>
                </button>
              )}
              <a
                className="co-reference__resource-row co-reference__download-button"
                href={`data:text/plain;charset=utf-8,${encodeURIComponent(factSheet)}`}
                download={fileName}
                aria-label="Download fact sheet"
              >
                <span className="co-reference__resource-label">Fact Sheet</span>
                <span className="co-reference__resource-status">Download <span aria-hidden="true">↓</span></span>
              </a>
              {reference.assets?.photoLibrary ? (
                <a className="co-reference__resource-row" href={reference.assets.photoLibrary} target="_blank" rel="noreferrer">
                  <span className="co-reference__resource-label">Photo Library</span>
                  <span className="co-reference__resource-status">Open <span aria-hidden="true">↗</span></span>
                </a>
              ) : (
                <button className="co-reference__resource-row" type="button" disabled>
                  <span className="co-reference__resource-label">Photo Library</span>
                  <span className="co-reference__resource-status">Unavailable</span>
                </button>
              )}
            </div>
          </section>

          <section className="co-reference__section co-reference__contact" aria-labelledby="co-reference-contact-title">
            <div className="co-reference__contact-mark" aria-hidden="true">C</div>
            <div className="co-reference__contact-copy">
              <p className="co-reference__eyebrow">Hotel contact</p>
              <h2 id="co-reference-contact-title">
                {reference.contact ? reference.contact.name : "No verified contact listed"}
              </h2>
              {reference.contact ? (
                <div className="co-reference__contact-details">
                  <span>{reference.contact.department}</span>
                  <a href={`mailto:${reference.contact.email}`}>{reference.contact.email}</a>
                </div>
              ) : (
                <p className="co-reference__note">Unavailable · no verified official hotel contact recorded.</p>
              )}
            </div>
          </section>
        </aside>
      </div>

      <section className="co-reference__section co-reference__sources" aria-labelledby="co-reference-sources-title">
        <header className="co-reference__heading co-reference__sources-heading">
          <div>
            <p className="co-reference__eyebrow">Check the record</p>
            <h2 id="co-reference-sources-title">Official supporting sources</h2>
          </div>
          <span>{sources.length} {sources.length === 1 ? "source" : "sources"}</span>
        </header>
        {sources.length ? (
          <ol className="co-reference__source-list">
            {sources.map(source => (
              <li key={source.id}>
                <div className="co-reference__source-main">
                  <a href={source.url} target="_blank" rel="noreferrer">{source.title}<span aria-hidden="true"> ↗</span></a>
                  {source.note ? <p>{source.note}</p> : null}
                </div>
                <time dateTime={source.checkedOn}>Checked {source.checkedOn}</time>
              </li>
            ))}
          </ol>
        ) : (
          <div className="co-reference__sources-empty">
            <strong>No official source links are recorded yet.</strong>
            <p>Use the hotel’s official website to confirm details before relying on them.</p>
          </div>
        )}
      </section>
    </div>
  );
}
