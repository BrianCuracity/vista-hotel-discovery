import { curatedOpportunities } from "../curatedOpportunities";
import "./invitation-images.css";

const opportunities = curatedOpportunities.slice(0, 3);

function InvitationWithImages() {
  return (
    <section className="eimage-invitation" aria-labelledby="eimage-title">
      <header className="eimage-intro">
        <p className="eimage-kicker">For Luxury Columnist</p>
        <h1 id="eimage-title">Three stories worth a closer look.</h1>
        <p className="eimage-lede">
          We’ve gathered three hotel and topic pairings for your consideration.
          Browse the opportunities below, then choose <strong>one</strong> in
          the Curacity marketplace.
        </p>
      </header>

      <div className="eimage-list" aria-label="Hotel and topic opportunities">
        {opportunities.map((item, index) => (
          <article className="eimage-card" key={item.id}>
            <img
              className="eimage-photo"
              src={item.image}
              alt={`Illustrative ${item.topic.toLowerCase()} scene; not a photograph of ${item.hotel}.`}
            />
            <div className="eimage-card-copy">
              <p className="eimage-index">Opportunity 0{index + 1}</p>
              <p className="eimage-topic">{item.topic}</p>
              <h2>{item.hotel}</h2>
              <p className="eimage-location">
                {item.city}, {item.region}
              </p>
              <p className="eimage-standout">{item.standout}</p>
            </div>
          </article>
        ))}
      </div>

      <section className="eimage-deadline" aria-label="Invitation deadline">
        <span className="eimage-deadline-rule" aria-hidden="true" />
        <p>
          <strong>Choose one opportunity by November 12, 2026.</strong>
          <br />
          This invitation cutoff is illustrative.
        </p>
      </section>

      <div className="eimage-action">
        <a className="eimage-cta" href="/discover">
          Explore in Curacity
          <span aria-hidden="true">→</span>
        </a>
        <p className="eimage-note">
          The images are illustrative topic photography and may not depict the
          properties described.
        </p>
      </div>
    </section>
  );
}

export default InvitationWithImages;
