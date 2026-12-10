import { useState } from "react";
import logo from "../assets/curacity-vista-logo.png";
import InvitationWithImages from "./email-templates/InvitationWithImages";
import { curatedOpportunities } from "./curatedOpportunities";
import "./email-templates.css";

const templates = [
  { id: "opportunities", name: "Choose a hotel topic", subject: "Three hotel stories for Luxury Columnist", preheader: "Explore a small selection of hotel and topic opportunities, then choose one in Curacity." },
  { id: "opportunities-images", name: "Choose a hotel topic · with images", subject: "Find your next hotel story", preheader: "Three hotel-topic opportunities selected for Luxury Columnist. Explore the details and choose one." },
  { id: "confirmation", name: "Assignment confirmation", subject: "Your Walker Hotel Greenwich Village activation is assigned", preheader: "Your publication date is November 23, 2026. Open your activation to continue." },
  { id: "reminder", name: "Deadline reminder", subject: "A quick note: your Walker Hotel Greenwich Village story is due November 23", preheader: "Five days remain until your publication deadline. If it’s already live, submit the URL in your activation." },
] as const;

export default function EmailTemplateLibrary({ navigate }: { navigate: (path: string) => void }) {
  const params = new URLSearchParams(window.location.search);
  const selected = templates.find(t => t.id === params.get("template")) ?? templates[0];
  const [shareStatus, setShareStatus] = useState("");
  const [fallbackLink, setFallbackLink] = useState("");
  const select = (id: string) => {
    setShareStatus(""); setFallbackLink("");
    navigate(`/mission-control?section=emails&template=${id}`);
  };
  const copyLink = async () => {
    const url = new URL("/mission-control", window.location.origin);
    url.searchParams.set("section", "emails"); url.searchParams.set("template", selected.id);
    try {
      await navigator.clipboard.writeText(url.href);
      setShareStatus("Preview link copied."); setFallbackLink("");
    } catch {
      setFallbackLink(url.href); setShareStatus("Select and copy the preview link below.");
    }
  };
  return <section className="etl" aria-labelledby="etl-title">
    <header className="mp-header"><div><p className="mp-kicker">Curacity Admin</p><h1 id="etl-title">Email Templates</h1><p>Publisher communications, from the first opportunity to the published article.</p></div></header>
    <nav className="etl-tabs" aria-label="Email templates">
      {templates.map(t => <button key={t.id} aria-current={selected.id === t.id ? "page" : undefined} onClick={() => select(t.id)}>{t.name}</button>)}
    </nav>
    <div className="etl-toolbar"><div><strong>{selected.name}</strong><p>Sample content for Luxury Columnist · preview only, no email is sent.</p></div><button className="mp-button secondary" onClick={copyLink}>Copy preview link</button></div>
    <p className="etl-share-status" role="status">{shareStatus}</p>
    {fallbackLink && <label className="mp-field">Preview link<input readOnly value={fallbackLink} onFocus={e => e.currentTarget.select()} /></label>}
    <div className="etl-stage">
      <dl className="etl-meta"><div><dt>Subject</dt><dd>{selected.subject}</dd></div><div><dt>Preheader</dt><dd>{selected.preheader}</dd></div></dl>
      <article className="etl-email" aria-label={`${selected.name} email preview`}>
        <header className="etl-email-header"><img src={logo} alt="Curacity Vista" /><span>Publisher opportunities</span></header>
        <div className="etl-email-body">
          {selected.id === "opportunities" ? <Opportunities /> : selected.id === "opportunities-images" ? <InvitationWithImages /> : selected.id === "confirmation" ? <Confirmation /> : <Reminder />}
        </div>
        <footer className="etl-email-footer"><p>Curacity VISTA · Publisher opportunities, thoughtfully matched.</p><p>This email is for Luxury Columnist.</p></footer>
      </article>
    </div>
  </section>;
}

function Opportunities() {
  const hotels = curatedOpportunities.slice(0, 3);
  return <><p className="etl-eyebrow">A note for Luxury Columnist</p><h2>A few story possibilities.</h2><p>We’ve gathered three hotel and topic pairings that may suit your coverage. Take a look, then choose <strong>one</strong> to explore further.</p>
    <div className="etl-opportunities">{hotels.map((opportunity, i) => <section className="etl-opportunity" key={opportunity.id}><span className="etl-number">0{i+1}</span><div><p className="etl-location">{opportunity.city}, {opportunity.region}</p><h3>{opportunity.hotel}</h3><strong className="etl-topic">{opportunity.topic}</strong><p>{opportunity.standout}</p></div></section>)}</div>
    <p className="etl-cutoff">Interested? Choose one hotel topic in the marketplace by <strong>November 12, 2026.</strong></p><EmailCTA href="/discover">Review hotel topics</EmailCTA>
    <p className="etl-note">You’ll choose in the marketplace. Opening this email or browsing the topics does not commit you.</p><p className="etl-note">Opportunity availability and dates are illustrative.</p></>;
}
function Confirmation() {
  return <><p className="etl-eyebrow">Activation assigned</p><p className="etl-eyebrow">Assigned to Luxury Columnist</p><h2>Your article is assigned.</h2><p>Curacity has assigned you the <strong>Fine Dining</strong> topic for <strong>Walker Hotel Greenwich Village</strong> in New York City.</p>
    <PublicationWindow /><p>You can now begin writing. Your assignment confirms the publication date above and closes the alternate offers for this article.</p>
    <div className="etl-next"><strong>Publish on your site.</strong><p>When your story is live, return to this activation and submit its URL.</p></div><EmailCTA href="/content">Open activation</EmailCTA><p className="etl-note">The property detail shown here is illustrative for this design preview.</p></>;
}
function Reminder() {
  return <><p className="etl-eyebrow">A friendly reminder</p><p className="etl-location">Wednesday, November 18, 2026</p><h2>Your publication deadline is approaching.</h2><p>A quick reminder for your <strong>Fine Dining</strong> activation at <strong>Walker Hotel Greenwich Village</strong>.</p>
    <PublicationWindow /><p className="etl-countdown"><strong>5 days left</strong> · Please publish by Monday, November 23.</p><p>If your story is already live, you can submit its URL now. Otherwise, open your activation when you’re ready to add the live link.</p><EmailCTA href="/content">Open activation</EmailCTA><p className="etl-note">The property detail shown here is illustrative for this design preview.</p></>;
}
function PublicationWindow() {
  return <section className="etl-window" aria-label="Assigned publication date"><span>Your publication date</span><strong>November 23, 2026</strong><p>Publish on your own site by this date.</p></section>;
}
function EmailCTA({href, children}: {href: string; children: string}) {
  return <div className="etl-cta-wrap"><a className="etl-cta" href={href}>{children}<span aria-hidden="true"> →</span></a></div>;
}
