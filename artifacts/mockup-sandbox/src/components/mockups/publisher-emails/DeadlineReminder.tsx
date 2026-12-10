import { EmailShell, emailRoute } from "./_shared/EmailShell";

export function DeadlineReminder() {
  return (
    <EmailShell
      subject="A quick note: your Vale Estate story is due November 23"
      preheader="Five days remain in your publication window. If it’s already live, submit the URL in your activation."
      eyebrow="A friendly reminder"
    >
      <p className="publisher-email-reminder-date">WEDNESDAY, NOVEMBER 18, 2026</p>
      <h1>Your publication<br />window is closing.</h1>
      <p className="publisher-email-lede">
        A quick reminder for your <strong>Farm-to-table dining</strong> activation at <strong>The Vale Estate</strong>.
      </p>

      <section className="publisher-email-reminder-panel" aria-label="Publication deadline">
        <div>
          <span className="publisher-email-date-kicker">PUBLICATION WINDOW</span>
          <strong>Nov 20–23, 2026</strong>
        </div>
        <div className="publisher-email-days-left"><strong>5</strong><span>days left</span></div>
        <p>Please publish by <strong>Monday, November 23</strong>. If your story is already live, you can submit its URL now.</p>
      </section>

      <p className="publisher-email-body-copy">
        Open your activation to add the live link when you’re ready. If you’re still working on the piece, your committed date range is here for reference.
      </p>

      <div className="publisher-email-cta-wrap">
        <a className="publisher-email-cta" href={emailRoute("/content")}>Open activation <span aria-hidden="true">→</span></a>
      </div>
      <p className="publisher-email-small-note">The property detail shown here is illustrative for this design preview.</p>
    </EmailShell>
  );
}

export default DeadlineReminder;
