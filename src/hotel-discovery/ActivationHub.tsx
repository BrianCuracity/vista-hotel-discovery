import type { Draft, Project } from "./contentModel";
import { contentTitle, isOverdue, purposeLabel, stageLabel, validDate } from "./contentModel";
import { hotels } from "./catalog";
import { readPublisherProfile } from "./publisherProfile";
import { activationCollections } from "./activationCollections";
import "./activation-hub.css";

type Props = {
  projects: Project[]; drafts: Draft[]; blocked: boolean;
  navigate: (path: string) => void; onDelete: (draft: Draft) => void;
};
const dateLabel = (date: string) => validDate(date)
  ? new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`))
  : "Date not set";
const hotelNames = (ids: string[]) => ids.map((id) => hotels.find((hotel) => hotel.id === id)?.name ?? id).join(" · ");

export function ActivationHub({ projects, drafts, blocked, navigate, onDelete }: Props) {
  const profile = readPublisherProfile();
  const pieces = activationCollections(projects, drafts, profile.publisher?.id ?? null);
  const workspace = new URLSearchParams(window.location.search).get("view") === "workspace";
  const workspaceCount = pieces.drafts.length + pieces.active.length;
  const visibleCount = workspace ? workspaceCount : pieces.published.length;
  const disabled = blocked || !profile.publisher;
  const start = () => navigate("/content/new");
  const draftCard = (draft: Draft) => <section key={draft.id} className="hd-content-draft-card" aria-label={contentTitle(draft)}>
    <div className="hd-content-draft-copy">
      <p className="hd-eyebrow">Gathering hotels</p>
      <h2>{contentTitle(draft)}</h2>
      <p>{draft.hotelIds.length ? hotelNames(draft.hotelIds) : "Select hotels and shape your idea."}</p>
      <p>{purposeLabel(draft.purpose)}</p>
    </div>
    <div className="hd-entry-actions">
      <button className="hd-primary-button" disabled={disabled} onClick={() => navigate(`/content/new?${new URLSearchParams({ draft: draft.id })}`)}>Continue gathering</button>
      <button className="hd-secondary-button" disabled={disabled} onClick={() => onDelete(draft)}>Delete draft</button>
    </div>
  </section>;
  return <main className="hd-content-main">
    <header className="hd-page-head">
      <p className="hd-eyebrow">{workspace ? "Plan and create" : "Published content"}</p>
      <h1>{workspace ? "My Activation Workspace" : "My Activations"}</h1>
      <p>{workspace ? "Gather hotels and draft your next piece. Once published, it appears in My Activations." : "Your published pieces, with the hotels covered and links to the live articles."}</p>
    </header>
    <div className="hd-content-toolbar hd-activation-toolbar">
      <nav className="hd-activation-areas" aria-label="Activation areas">
        <button type="button" aria-current={!workspace ? "page" : undefined} onClick={() => navigate("/content")}>My Activations <span className="hd-count">{profile.publisher ? pieces.published.length : "—"}</span></button>
        <button type="button" aria-current={workspace ? "page" : undefined} onClick={() => navigate("/content?view=workspace")}>My Activation Workspace <span className="hd-count">{profile.publisher ? workspaceCount : "—"}</span></button>
      </nav>
      {visibleCount > 0 && <button className="hd-primary-button" disabled={disabled} onClick={start}>Explore award demo</button>}
    </div>
    {!profile.publisher ? <section className="hd-content-empty" role="alert"><h2>Your profile is unavailable.</h2><p>{profile.error} Your content could not be scoped to your profile.</p></section> :
      workspace ? <section aria-label="My Activation Workspace">
        {pieces.drafts.map(draftCard)}
        <div className="hd-project-list">{pieces.active.map((project) => <button type="button" className="hd-project-row" key={project.id} onClick={() => navigate(`/content/${encodeURIComponent(project.id)}`)}>
          <span className="hd-project-row-main"><span className="hd-project-overline">{hotelNames(project.hotelIds)}</span><strong>{contentTitle(project)}</strong><span className="hd-project-purpose">{purposeLabel(project.purpose)}</span></span>
          <span className="hd-project-row-meta"><span className={`hd-status hd-status-${project.status}`}>{stageLabel(project.status)}</span><span className={isOverdue(project) ? "hd-overdue" : ""}>{isOverdue(project) ? "Overdue · " : "Planned · "}{dateLabel(project.expectedDate)}</span><span className="hd-row-arrow" aria-hidden="true">↗</span></span>
        </button>)}</div>
         {!workspaceCount && <section className="hd-content-empty"><p className="hd-eyebrow">Earlier content</p><h2>No earlier unfinished pieces.</h2><p>New work begins with a Curacity award, not a content-type questionnaire.</p><button className="hd-primary-button" disabled={disabled} onClick={start}>Explore award demo</button></section>}
        {pieces.legacyIdeas.length > 0 && <details className="hd-legacy-ideas"><summary>Earlier ideas in this browser ({pieces.legacyIdeas.length})</summary><p>These older ideas don’t have a profile assigned. Review one before starting drafting with your current profile.</p>{pieces.legacyIdeas.map(draftCard)}</details>}
      </section> :
      <section aria-label="My Activations">
         {!pieces.published.length ? <section className="hd-content-empty"><p className="hd-eyebrow">Earlier published activations</p><h2>No earlier publications recorded.</h2><p>Your legacy pieces remain accessible in My Activation Workspace.</p><button className="hd-primary-button" disabled={disabled} onClick={start}>Explore award demo</button></section> :
          <div className="hd-project-list">{pieces.published.map((project) => {
            const publication = project.publication;
            const title = publication ? contentTitle({ ...project, purpose: publication.purpose, hotelIds: publication.hotelIds }) : contentTitle(project);
            return <article className="hd-activation-record" key={project.id}>
              <button type="button" className="hd-project-row" onClick={() => navigate(`/content/${encodeURIComponent(project.id)}`)}>
                <span className="hd-project-row-main"><span className="hd-project-overline">{publication ? hotelNames(publication.hotelIds) : "Publication details unavailable"}</span><strong>{title}</strong>{publication && <span className="hd-project-purpose">{purposeLabel(publication.purpose)}</span>}</span>
                <span className="hd-project-row-meta"><span className="hd-status hd-status-finished">Published</span>{publication && <span>Published · {dateLabel(publication.actualDate)}</span>}<span className="hd-row-arrow" aria-hidden="true">↗</span></span>
              </button>
              {publication && <a className="hd-activation-link" href={publication.url} target="_blank" rel="noopener noreferrer" aria-label={`View published article: ${title}`}>View published article ↗</a>}
            </article>;
          })}</div>}
      </section>}
  </main>;
}
