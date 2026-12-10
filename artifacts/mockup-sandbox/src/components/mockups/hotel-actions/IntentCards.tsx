import { useState } from "react";
import "./_group.css";
import "./_IntentCards.css";

export function IntentCards() {
  const hotel = { id: "mercer-house", name: "The Mercer House" };
  const location = "New York City, New York, USA";
  const criteria = {};
  const criteriaToParams = (_: object) => "";
  const [saved, setSaved] = useState(false);
  const [status, setStatus] = useState("");

  const onSave = () => {
    const nextSaved = !saved;
    setSaved(nextSaved);
    setStatus(nextSaved
      ? `${hotel.name} is saved to your hotel bookmarks. No piece or claim was created.`
      : `${hotel.name} was removed from your saved hotels.`);
  };

  const startPiece = () => {
    const params = new URLSearchParams({
      hotel: hotel.id,
      returnTo: `/hotels/${encodeURIComponent(hotel.id)}?${criteriaToParams(criteria)}`,
    });
    const destination = `/content/new?${params}`;
    setStatus(`Preview: ${destination} opens an unclaimed draft with ${hotel.name} selected. No title, deadline, or claim is required; your profile identity is added automatically.`);
  };

  return (
    <main className="hd-app intent-preview">
      <section className="intent-panel" aria-labelledby="intent-title">
        <header className="intent-context">
          <span className="intent-context-mark" aria-hidden="true">C</span>
          <div>
            <p className="intent-kicker">Hotel in focus</p>
            <h1>{hotel.name}</h1>
            <p className="intent-location">{location}</p>
          </div>
        </header>

        <div className="intent-intro">
          <p className="intent-eyebrow">Choose your intention</p>
          <h2 id="intent-title">What would you like to do?</h2>
          <p className="intent-guidance">A piece is a working draft. A save is only a bookmark.</p>
        </div>

        <div className="intent-options">
          <article className="intent-card intent-card-featured">
            <div className="intent-card-top">
              <span className="intent-icon intent-icon-compose" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path d="M4.5 19.5h4l10.7-10.7a2.12 2.12 0 0 0-3-3L5.5 16.5l-1 3Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="m14.8 6.2 3 3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                  <path d="M13 20h7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
              </span>
              <span className="intent-step">01 / MAKE</span>
            </div>
            <h3>Develop a piece</h3>
            <p>Open a working draft with this hotel already selected. Shape the story when you’re ready.</p>
            <p className="intent-assurance">Unclaimed · no title or deadline needed</p>
            <button className="intent-cta intent-cta-primary" type="button" onClick={startPiece}>
              Start a content piece
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="M4 10h11m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </article>

          <article className="intent-card intent-card-save">
            <div className="intent-card-top">
              <span className="intent-icon intent-icon-bookmark" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path d="M6.5 4.75A1.75 1.75 0 0 1 8.25 3h7.5a1.75 1.75 0 0 1 1.75 1.75V21l-5.5-3.5L6.5 21V4.75Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                  <path d="M9 7h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </span>
              <span className="intent-step">02 / KEEP</span>
            </div>
            <h3>Keep for later</h3>
            <p>Bookmark this hotel alongside any others you’re collecting for future reference.</p>
            <p className="intent-assurance">Bookmark only · no project or claim</p>
            <button
              className={`intent-cta intent-cta-save${saved ? " is-saved" : ""}`}
              type="button"
              aria-pressed={saved}
              onClick={onSave}
            >
              {saved ? "Unsave hotel" : "Save hotel"}
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                {saved
                  ? <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                  : <path d="M4 10h11m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />}
              </svg>
            </button>
          </article>
        </div>
        <p className="intent-status" role="status" aria-live="polite">{status || "No action taken yet."}</p>
      </section>
    </main>
  );
}
