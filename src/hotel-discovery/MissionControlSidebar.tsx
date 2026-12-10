import { useState } from "react";
import curacityLogo from "../assets/curacity-vista-logo.png";
import "./mission-control-sidebar.css";

type Props = {
  taxonomy: boolean;
  emails: boolean;
  onActivations: () => void;
  onTopics: () => void;
};

type GroupName = "Hotels" | "Distribution" | "Reporting";

function LineIcon({ kind }: { kind: "hotel" | "distribution" | "reporting" | "topics" }) {
  if (kind === "hotel") return <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 17V4.5A1.5 1.5 0 0 1 5.5 3h9A1.5 1.5 0 0 1 16 4.5V17M2.5 17h15M7 6h1m4 0h1M7 9h1m4 0h1M7 12h1m4 0h1M9 17v-2h2v2" /></svg>;
  if (kind === "distribution") return <svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2.5" y="4" width="15" height="12" rx="1.5" /><path d="m3.5 5 6.5 5.5L16.5 5" /></svg>;
  if (kind === "reporting") return <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 5.5A2.5 2.5 0 1 1 5.5 3 2.5 2.5 0 0 1 8 5.5ZM17 5.5A2.5 2.5 0 1 1 14.5 3 2.5 2.5 0 0 1 17 5.5ZM5.5 8.5c0 2-1 3-2.5 4M14.5 8.5c0 2 1 3 2.5 4" /></svg>;
  return <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 4.5h14M3 9.5h10M3 14.5h7" /><circle cx="15" cy="13.5" r="2.5" /><path d="M15 10v1M15 16v1" /></svg>;
}

function Chevron({ open }: { open: boolean }) {
  return <svg className={`mc-sidebar-chevron${open ? " is-open" : ""}`} viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>;
}

export default function MissionControlSidebar({ taxonomy, emails, onActivations, onTopics }: Props) {
  const [expanded, setExpanded] = useState<Record<GroupName, boolean>>({
    Hotels: true,
    Distribution: true,
    Reporting: true,
  });
  const activeActivation = !taxonomy && !emails;

  const toggle = (group: GroupName) => {
    setExpanded(current => ({ ...current, [group]: !current[group] }));
  };

  return <nav className="mp-nav mc-sidebar" aria-label="Mission Control">
    <div className="mc-sidebar-brand">
      <img className="mc-sidebar-logo" src={curacityLogo} alt="Curacity VISTA" />
      <span className="mc-brand-mark" aria-hidden="true"><i /><i /><i /></span>
    </div>
    <div className="mc-sidebar-scroll">
      <p className="mc-sidebar-caption">Mission Control</p>
      <div className="mc-sidebar-topics">
        <button className={`mc-sidebar-link mc-topics-link${taxonomy ? " is-active" : ""}`} type="button" aria-current={taxonomy ? "page" : undefined} onClick={onTopics}>
          <span className="mc-group-icon"><LineIcon kind="topics" /></span><span>Vista AI Topics</span>
        </button>
      </div>
      <section className="mc-sidebar-group" aria-labelledby="mc-hotels-label">
        <button className="mc-group-toggle" id="mc-hotels-label" type="button" aria-expanded={expanded.Hotels} onClick={() => toggle("Hotels")}>
          <span className="mc-group-icon"><LineIcon kind="hotel" /></span><span>Hotels</span><Chevron open={expanded.Hotels} />
        </button>
        {expanded.Hotels && <div className="mc-group-items">
          <span className="mc-disabled-item" aria-disabled="true">Hotel Configurations</span>
          <span className="mc-disabled-item" aria-disabled="true">Onboarding Flow</span>
          <span className="mc-disabled-item" aria-disabled="true">Reconciliation</span>
        </div>}
      </section>
      <section className="mc-sidebar-group" aria-labelledby="mc-distribution-label">
        <button className="mc-group-toggle" id="mc-distribution-label" type="button" aria-expanded={expanded.Distribution} onClick={() => toggle("Distribution")}>
          <span className="mc-group-icon"><LineIcon kind="distribution" /></span><span>Distribution</span><Chevron open={expanded.Distribution} />
        </button>
        {expanded.Distribution && <div className="mc-group-items">
          <span className="mc-disabled-item" aria-disabled="true">Publisher Config</span>
          <button className={`mc-sidebar-link${activeActivation ? " is-active" : ""}`} type="button" aria-current={activeActivation ? "page" : undefined} onClick={onActivations}>Activation Scheduler</button>
          <span className="mc-disabled-item" aria-disabled="true">Newsletter Scheduler</span>
          <span className="mc-disabled-item" aria-disabled="true">Content Builder</span>
        </div>}
      </section>
      <section className="mc-sidebar-group" aria-labelledby="mc-reporting-label">
        <button className="mc-group-toggle" id="mc-reporting-label" type="button" aria-expanded={expanded.Reporting} onClick={() => toggle("Reporting")}>
          <span className="mc-group-icon"><LineIcon kind="reporting" /></span><span>Reporting</span><Chevron open={expanded.Reporting} />
        </button>
        {expanded.Reporting && <div className="mc-group-items">
          <span className="mc-disabled-item" aria-disabled="true">GRR</span>
          <span className="mc-disabled-item" aria-disabled="true">QBR</span>
          <span className="mc-disabled-item" aria-disabled="true">Report Builder</span>
          <span className="mc-disabled-item" aria-disabled="true">Churn Risk</span>
        </div>}
      </section>
    </div>
    <div className="mc-sidebar-footer"><span className="mc-admin-pill">Curacity Admin</span></div>
    <div className="mc-mobile-switcher" aria-label="Mission Control sections">
      <button type="button" aria-current={activeActivation ? "page" : undefined} onClick={onActivations}>Activation Scheduler</button>
      <button type="button" aria-current={taxonomy ? "page" : undefined} onClick={onTopics}>Vista AI Topics</button>
    </div>
  </nav>;
}
