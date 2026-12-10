import { EmailShell, emailRoute } from "./_shared/EmailShell";

const opportunities = [
  {
    location: "NAPA VALLEY, CALIFORNIA",
    hotel: "The Vale Estate",
    topic: "Farm-to-table dining",
    detail: "Its working farm grows ingredients for the restaurant’s changing seasonal tasting menu.",
  },
  {
    location: "NEW YORK CITY, NEW YORK",
    hotel: "Atelier No. 8",
    topic: "Arts & culture",
    detail: "A rotating residency gives local ceramicists a working studio and space to exhibit new pieces.",
  },
  {
    location: "MIAMI, FLORIDA",
    hotel: "Tideglass Miami",
    topic: "Wellness & spa",
    detail: "An ocean-facing bathhouse pairs saltwater soaking with guided sunrise breathwork.",
  },
];

export function Opportunities() {
  return (
    <EmailShell
      subject="Three hotel stories for Luxury Columnist"
      preheader="Explore a small selection of hotel and topic opportunities, then choose one in Curacity."
      eyebrow="A note for Luxury Columnist"
    >
      <h1>A few story<br />possibilities.</h1>
      <p className="publisher-email-lede">
        We’ve gathered three hotel and topic pairings that may suit your coverage. Take a look, then choose <strong>one</strong> to explore further.
      </p>

      <div className="publisher-email-opportunities">
        {opportunities.map((item, index) => (
          <section className="publisher-email-opportunity" key={item.hotel}>
            <div className="publisher-email-opportunity-index">0{index + 1}</div>
            <div className="publisher-email-opportunity-copy">
              <p className="publisher-email-location">{item.location}</p>
              <h2>{item.hotel}</h2>
              <span className="publisher-email-topic">{item.topic}</span>
              <p className="publisher-email-fact">{item.detail}</p>
            </div>
          </section>
        ))}
      </div>

      <div className="publisher-email-cutoff">
        <span className="publisher-email-cutoff-mark" aria-hidden="true" />
        <p><strong>Interested?</strong> Choose one hotel topic in the marketplace by <strong>November 12, 2026.</strong></p>
      </div>

      <div className="publisher-email-cta-wrap">
        <a className="publisher-email-cta" href={emailRoute("/discover")}>Review hotel topics <span aria-hidden="true">→</span></a>
      </div>
      <p className="publisher-email-reassurance">You’ll choose in the marketplace. Opening this email or browsing the topics does not commit you.</p>
      <p className="publisher-email-disclaimer">Opportunity names and details in this concept are illustrative.</p>
    </EmailShell>
  );
}

export default Opportunities;
