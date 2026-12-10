import type { ReactNode } from "react";
import "../_group.css";

type EmailShellProps = {
  subject: string;
  preheader: string;
  eyebrow: string;
  children: ReactNode;
  footer?: ReactNode;
};

export function emailRoute(path: "/discover" | "/content") {
  return new URL(path, window.location.origin).toString();
}

export function EmailShell({ subject, preheader, eyebrow, children, footer }: EmailShellProps) {
  return (
    <main className="publisher-email-review">
      <section className="publisher-email-meta" aria-label="Email preview details">
        <div className="publisher-email-meta-row"><span>SUBJECT</span><strong>{subject}</strong></div>
        <div className="publisher-email-meta-row"><span>PREHEADER</span><p>{preheader}</p></div>
      </section>
      <article className="publisher-email">
        <header className="publisher-email-header">
          <img className="publisher-email-logo" src="/__mockup/images/publisher-emails/curacity-vista.svg" alt="Curacity VISTA" />
          <span className="publisher-email-header-label">PUBLISHER OPPORTUNITIES</span>
        </header>
        <div className="publisher-email-rule" />
        <div className="publisher-email-content">
          <p className="publisher-email-eyebrow">{eyebrow}</p>
          {children}
        </div>
        <footer className="publisher-email-footer">
          {footer ?? <p>Curacity VISTA · Publisher opportunities, thoughtfully matched.</p>}
          <p className="publisher-email-footer-note">This email is for Luxury Columnist.</p>
        </footer>
      </article>
      <p className="publisher-email-review-note">Email design preview · links open the Curacity publisher workspace.</p>
    </main>
  );
}

export default EmailShell;
