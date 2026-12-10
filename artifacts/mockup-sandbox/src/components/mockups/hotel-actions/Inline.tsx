import { useState } from "react";
import "./_group.css";
import "./_Inline.css";

export function Inline() {
  const hotel = { id: "mercer-house", name: "The Mercer House" };
  const location = "New York City, New York, USA";
  const criteria = {};
  const criteriaToParams = (_: object) => "";
  const [saved, setSaved] = useState(false);
  const [status, setStatus] = useState("");

  const onSave = (_hotelId: string) => {
    const nextSaved = !saved;
    setSaved(nextSaved);
    setStatus(nextSaved
      ? "Saved for later. This bookmark can sit alongside hotels from anywhere; no project or claim was created."
      : "Removed from saved hotels. No draft or project was affected.");
  };

  const navigate = (_path: string) => {
    setStatus("Ready to continue: an unclaimed draft opens with The Mercer House selected. Your profile is added automatically; no title or deadline is required.");
  };

  return (
    <div className="hd-app action-preview inline-preview">
      <section className="hd-detail-hero inline-hero">
        <img className="hd-image" src="/__mockup/images/mercer-dining.jpg" alt="Illustrative dining room at The Mercer House" />
        <div className="hd-detail-copy inline-copy">
          <p className="hd-eyebrow">Hotel details</p>
          <h1>{hotel.name}</h1>
          <p className="inline-location">{location}</p>
        </div>
      </section>

      <section className="inline-actions" aria-label={`Actions for ${hotel.name}`}>
        <div className="inline-action-row">
          <button
            className="hd-primary-button"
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
          <p className="inline-description">Opens an unclaimed draft with this hotel selected; your profile is added automatically.</p>
        </div>
        <div className="inline-action-row inline-save-row">
          <button
            className="hd-save-detail"
            aria-pressed={saved}
            onClick={() => onSave(hotel.id)}
          >
            {saved ? "Unsave hotel" : "Save for later"}
          </button>
          <p className="inline-description">Keeps this hotel in your bookmarks only—not a project, claim, or deadline.</p>
        </div>
      </section>
      <p className="inline-status" role="status" aria-live="polite">{status}</p>
    </div>
  );
}
