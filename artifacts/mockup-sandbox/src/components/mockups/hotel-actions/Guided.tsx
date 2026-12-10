import { useState } from "react";
import "./_group.css";
import "./_Guided.css";

export function Guided() {
  const hotel = { id: "mercer-house", name: "The Mercer House" };
  const location = "New York City, New York, USA";
  const criteria = {};
  const criteriaToParams = (_: object) => "";
  const [saved, setSaved] = useState(false);
  const [status, setStatus] = useState("");

  const onSave = (_: string) => {
    const nextSaved = !saved;
    setSaved(nextSaved);
    setStatus(
      nextSaved
        ? "The Mercer House is saved for later. No draft or project was created."
        : "The Mercer House was removed from saved hotels. Any draft is unchanged.",
    );
  };

  const navigate = (_: string) => {
    setStatus(
      "Preview: an unclaimed draft opens with The Mercer House selected. No title is required; claiming comes later.",
    );
  };

  return (
    <div className="hd-app action-preview guided-preview">
      <section className="guided-panel" aria-labelledby="guided-hotel-name">
        <header className="guided-context">
          <p className="hd-eyebrow">Hotel selected</p>
          <h1 id="guided-hotel-name">{hotel.name}</h1>
          <p className="guided-location">{location}</p>
        </header>

        <div className="guided-lifecycle" aria-label="Draft lifecycle">
          <div className="guided-step guided-step-current">
            <span className="guided-step-marker" aria-hidden="true">1</span>
            <div>
              <p className="guided-step-kicker">Draft first</p>
              <p className="guided-step-copy">Start with this hotel. Add a title whenever you’re ready.</p>
            </div>
          </div>
          <div className="guided-step guided-step-later">
            <span className="guided-step-marker" aria-hidden="true">2</span>
            <div>
              <p className="guided-step-kicker">Claim later</p>
              <p className="guided-step-copy">Your profile is attached automatically. Claiming is a later choice.</p>
            </div>
          </div>
        </div>

        <button
          className="hd-primary-button guided-start"
          onClick={() => {
            const params = new URLSearchParams({
              hotel: hotel.id,
              returnTo: `/hotels/${encodeURIComponent(hotel.id)}?${criteriaToParams(criteria)}`,
            });
            navigate(`/content/new?${params}`);
          }}
        >
          Start a content piece
        </button>

        <details className="guided-details">
          <summary>What happens when I start?</summary>
          <p>
            A new or existing unclaimed draft opens with this hotel selected. There’s
            no required title, deadline, or claim at this step.
          </p>
        </details>

        <div className="guided-bookmark">
          <div className="guided-bookmark-copy">
            <span className="guided-bookmark-label">Just keeping a note?</span>
            <span className="guided-bookmark-description">Save this hotel without starting a piece.</span>
          </div>
          <button
            className="hd-save-detail guided-save"
            aria-pressed={saved}
            onClick={() => onSave(hotel.id)}
          >
            {saved ? "Unsave hotel" : "Save for later"}
          </button>
        </div>
      </section>
      <p className="guided-status" role="status" aria-live="polite">{status}</p>
    </div>
  );
}
