import { EmailShell, emailRoute } from "./_shared/EmailShell";

export function ClaimConfirmation() {
  return (
    <EmailShell
      subject="Your Vale Estate activation is confirmed"
      preheader="Your publication window is November 20–23, 2026. Open your activation to continue."
      eyebrow="Activation confirmed"
    >
      <p className="publisher-email-confirmation-label">CONFIRMED FOR LUXURY COLUMNIST</p>
      <h1>Your story is<br />set in motion.</h1>
      <p className="publisher-email-lede">
        You’ve claimed the <strong>Farm-to-table dining</strong> topic for <strong>The Vale Estate</strong> in Napa Valley.
      </p>

      <section className="publisher-email-date-panel" aria-label="Committed publication date range">
        <span className="publisher-email-date-kicker">YOUR PUBLICATION WINDOW</span>
        <strong>November 20–23, 2026</strong>
        <span>Publish on your own site within this date range.</span>
      </section>

      <p className="publisher-email-body-copy">
        Your claim is confirmed. Claiming this activation commits you to the dates above and closes the alternate topics for this slot.
      </p>

      <div className="publisher-email-next-step">
        <span className="publisher-email-step-number">01</span>
        <p><strong>Publish on your site.</strong><br />When your story is live, return to this activation and submit its URL.</p>
      </div>

      <div className="publisher-email-cta-wrap">
        <a className="publisher-email-cta" href={emailRoute("/content")}>Open activation <span aria-hidden="true">→</span></a>
      </div>
      <p className="publisher-email-small-note">The property detail shown here is illustrative for this design preview.</p>
    </EmailShell>
  );
}

export default ClaimConfirmation;
