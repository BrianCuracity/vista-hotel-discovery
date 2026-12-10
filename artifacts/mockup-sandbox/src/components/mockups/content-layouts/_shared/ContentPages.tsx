import { useEffect, useMemo, useRef, useState } from "react";
import type { ContentType, Draft, Plan, Project, Purpose, Publication } from "./contentModel";
import {
  addDraft, deleteDraft, updateDraft, startDrafting, contentStage, stageLabel, contentTitle, contentTypes, editProject, hotelError, isOverdue, localToday, newDraft,
  planError, previewPublishers, publicationError, purposeError, purposeLabel, transitionProject, validDate,
} from "./contentModel";
import { ContentStages } from "./ContentStages";
import type { LocalContentStore } from "./localPreview";
import type { CoverageHistory } from "./contentModel";
import { CoverageNotice } from "./Coverage";
import { destinations, hotels, topics, type SearchCriteria } from "./catalog";
import { criteriaFromParams, searchHotels } from "./search";
import { ResultCard, UniversalSearch } from "./DiscoveryComponents";
import { readPublisherProfile } from "./publisherProfile";

type PageProps = {
  store: LocalContentStore;
  history: CoverageHistory;
  page: "content" | "content-new" | "content-detail";
  projectId?: string;
  seedHotelId?: string;
  seedHotelIds?: string[];
  draftId?: string;
  returnTo?: string;
  replace: (path: string) => void;
  savedIds: string[];
  onSave: (id: string) => void;
  navigate: (path: string) => void;
};

const publisherName = (id: string) => previewPublishers.find((item) => item.id === id)?.name ?? "Unknown publisher";
const hotelName = (id: string) => hotels.find((item) => item.id === id)?.name ?? "Unknown hotel";
const dateLabel = (value: string) => {
  if (!validDate(value)) return "Date not set";
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${value}T12:00:00Z`));
};
const timeLabel = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(date);
};
const statusName = stageLabel;

export default function ContentPages({ store, history, page, projectId, seedHotelId, seedHotelIds, draftId, returnTo, replace, savedIds, onSave, navigate }: PageProps) {
  const project = useMemo(() => store.state.projects.find((item) => item.id === projectId), [store.state.projects, projectId]);
  return <div className="hd-content-area">
    <div className="hd-content-shell">
      <div className="hd-content-notice" role="note">
        <strong>Local preview · not authenticated · not coordinated</strong>
        <span>Pieces are stored in this browser only. Starting drafting does not reserve hotels; Saved Hotels are separate bookmarks, not commitments.</span>
      </div>
      {store.error && <div className="hd-content-error" role="alert">{store.error}</div>}
      {store.blocked && <div className="hd-content-blocked">Content changes are blocked until browser storage is available and valid.</div>}
      {page === "content" && <ProjectList projects={store.state.projects} drafts={store.state.drafts} blocked={store.blocked} navigate={navigate} onDelete={(draft) => {
        if (window.confirm(`Delete ${contentTitle(draft)}? Only this gathering piece will be deleted. Saved Hotels and other content will remain.`)) store.commit((state) => deleteDraft(state, draft));
      }} />}
      {page === "content-new" && (!draftId ? <PieceStarter key={JSON.stringify(seedHotelIds ?? seedHotelId ?? "new")} hotelIds={seedHotelIds ?? (seedHotelId !== undefined ? [seedHotelId] : [])} savedIds={savedIds} history={history} returnTo={returnTo} store={store} navigate={navigate} replace={replace} /> : <ProjectCreator
        key={draftId}
        draftId={draftId}
        store={store}
         history={history}
        savedIds={savedIds}
        onSave={onSave}
        navigate={navigate}
        returnTo={returnTo}
      />)}
      {page === "content-detail" && (project
         ? <ProjectDetail key={project.id} project={project} store={store} history={history} savedIds={savedIds} onSave={onSave} navigate={navigate} />
        : <main className="hd-content-main"><header className="hd-page-head"><button className="hd-breadcrumb" onClick={() => navigate("/content")}>← My Content</button><p className="hd-eyebrow">Project not found</p><h1>This project is not in this browser.</h1><p>Content projects are local to the browser where they were created.</p></header></main>)}
    </div>
  </div>;
}

function PieceStarter({ hotelIds, savedIds, history, returnTo, store, navigate, replace }: {
  hotelIds: string[]; savedIds: string[]; history: CoverageHistory; returnTo?: string; store: LocalContentStore;
  navigate: (path: string) => void; replace: (path: string) => void;
}) {
  const fromSaved = returnTo?.startsWith("/saved") ?? false;
  const uniqueIds = [...new Set(hotelIds)].filter((id) => !fromSaved || savedIds.includes(id));
  const lostSelection = fromSaved && uniqueIds.length < new Set(hotelIds).size;
  const selectedHotels = uniqueIds.map((id) => hotels.find((hotel) => hotel.id === id));
  const invalidHotel = hotelIds.some((id) => !hotels.some((hotel) => hotel.id === id));
  const hotelNames = selectedHotels.filter((hotel): hotel is typeof hotels[number] => Boolean(hotel)).map((hotel) => hotel.name);
  const [purpose, setPurpose] = useState<Purpose>({ type: "", other: "" });
  const [error, setError] = useState("");
  const submittedRef = useRef(false);
  const create = () => {
    if (invalidHotel || store.blocked || submittedRef.current || (fromSaved && !uniqueIds.length)) return;
    const issue = purposeError(purpose);
    if (issue) { setError(issue); return; }
    const draft = { ...newDraft(), purpose, hotelIds: uniqueIds };
    if (store.commit((state) => addDraft(state, draft))) {
      submittedRef.current = true;
      replace(`/content/new?${new URLSearchParams({ draft: draft.id, ...(returnTo ? { returnTo } : {}) })}`);
    }
  };
  return <main className="hd-content-main">
    <section className="hd-draft-entry" aria-labelledby="draft-entry-title">
      <header>
        <p className="hd-eyebrow">Gathering hotels · local preview</p>
        <h1 id="draft-entry-title">{invalidHotel ? (uniqueIds.length === 1 ? "This hotel is unavailable." : "Some selected hotels are unavailable.") : "Start a piece"}</h1>
        <p>{invalidHotel ? "No draft was created or changed, and no substitute hotel was selected." : hotelNames.length ? `${hotelNames.join(", ")} ${hotelNames.length === 1 ? "is" : "are"} initially selected. You can adjust this selection in the next step.` : "Choose a primary purpose. You can choose hotels and plan publication later."}</p>
      </header>
      <ContentStages stage="gathering" />
      {lostSelection && <p role="status">Unsaved hotels were removed from this pending selection. Return to Saved Hotels to review or add saved hotels. No earlier draft or bookmark was changed.</p>}
      {uniqueIds.map((id) => selectedHotels.some((hotel) => hotel?.id === id) && <div key={id} className="hd-piece-reminder"><strong>{hotelName(id)}</strong><CoverageNotice hotelId={id} history={history} reminder /></div>)}
      {!invalidHotel && <PurposeFields purpose={purpose} onChange={setPurpose} disabled={store.blocked} />}
      {error && <p role="alert">{error}</p>}
      <div className="hd-entry-actions">
        {!invalidHotel && <button className="hd-primary-button" disabled={store.blocked || (fromSaved && !uniqueIds.length)} onClick={create}>Create piece idea</button>}
        <button className="hd-secondary-button" onClick={() => navigate(returnTo || "/content")}>Cancel</button>
      </div>
      <p className="hd-content-small">No drafting commitment, deadline, or hotel reservation yet. Older unfinished pieces stay in My Content. Cancelling creates nothing and leaves your saves intact.</p>
    </section>
  </main>;
}

function ProjectList({ projects, drafts, blocked, navigate, onDelete }: { projects: Project[]; drafts: Draft[]; blocked: boolean; navigate: (path: string) => void; onDelete: (draft: Draft) => void }) {
  const [owner, setOwner] = useState("");
  const filtered = projects.filter((project) => !owner || project.publisherId === owner);
  return <main className="hd-content-main">
    <header className="hd-page-head">
      <p className="hd-eyebrow">Publisher workspace · local preview</p>
      <h1>My Content</h1>
      <p>Gathering hotels means selecting hotels and shaping an idea. In progress means the selection is decided and the article is being drafted. Published means the article is live. The publisher filter does not transfer ownership.</p>
    </header>
    <div className="hd-content-toolbar">
      <label className="hd-content-field hd-owner-filter"><span>Filter by preview publisher</span>
        <select value={owner} onChange={(event) => setOwner(event.target.value)}>
          <option value="">All publishers</option>
          {previewPublishers.map((publisher) => <option key={publisher.id} value={publisher.id}>{publisher.name}</option>)}
        </select>
      </label>
      <button className="hd-primary-button" disabled={blocked} onClick={() => navigate("/content/new")}>Start a content piece</button>
    </div>
    {drafts.map((draft) => <section key={draft.id} className="hd-content-draft-card" aria-label={contentTitle(draft)}>
      <div className="hd-content-draft-copy">
        <p className="hd-eyebrow">Gathering hotels · browser-local</p>
        <h2>{contentTitle(draft)}</h2>
        <p>Select hotels and shape this idea. It is not active coverage until you start drafting and stays independent of the publisher filter.</p>
      </div>
      <div className="hd-entry-actions"><button className="hd-primary-button" disabled={blocked} onClick={() => navigate(`/content/new?${new URLSearchParams({ draft: draft.id })}`)}>Continue gathering</button>
      <button className="hd-secondary-button" disabled={blocked} onClick={() => onDelete(draft)}>Delete draft</button></div>
    </section>)}
    {projects.length === 0 ? <section className="hd-content-empty">
      <p className="hd-eyebrow">A clear beginning</p><h2>No drafting or published pieces yet.</h2>
      <p>{drafts.length ? "Continue gathering hotels for any piece above when you are ready." : "Start with an idea, choose its purpose and hotels, then start drafting with your existing publisher profile."}</p>
      {!drafts.length && <button className="hd-primary-button" disabled={blocked} onClick={() => navigate("/content/new")}>Create your first project</button>}
    </section> : filtered.length === 0 ? <section className="hd-content-empty"><h2>No projects for this publisher.</h2><p>Choose another owner or return to all publishers.</p><button className="hd-filter-clear" onClick={() => setOwner("")}>Show all projects</button></section> :
      <div className="hd-project-list">
        {filtered.map((project) => <button type="button" className="hd-project-row" key={project.id} onClick={() => navigate(`/content/${encodeURIComponent(project.id)}`)}>
          <span className="hd-project-row-main"><span className="hd-project-overline">{publisherName(project.publisherId)} <i>·</i> {project.hotelIds.length ? project.hotelIds.map(hotelName).join(" · ") : "No hotels selected"}</span><strong>{contentTitle(project)}</strong><span className="hd-project-purpose">{purposeLabel(project.purpose)}</span></span>
          <span className="hd-project-row-meta"><StatusBadge status={project.status} /><span className={isOverdue(project) ? "hd-overdue" : ""}>{isOverdue(project) ? "Overdue · " : "Planned · "}{dateLabel(project.expectedDate)}</span><span className="hd-row-arrow" aria-hidden="true">↗</span></span>
        </button>)}
      </div>}
  </main>;
}

function StatusBadge({ status }: { status: Project["status"] }) {
  return <span className={`hd-status hd-status-${status}`}>{statusName(status)}</span>;
}

function ProjectCreator({ store, history, savedIds, onSave, navigate, returnTo, draftId }: {
  store: LocalContentStore;
  history: CoverageHistory;
  savedIds: string[];
  onSave: (id: string) => void;
  navigate: (path: string) => void;
  returnTo?: string;
  draftId: string;
}) {
  const storedDraft = store.state.drafts.find((item) => item.id === draftId) ?? null;
  const [draft, setDraft] = useState<Draft | null>(storedDraft);
  const [localError, setLocalError] = useState("");
  const [claimAttempted, setClaimAttempted] = useState(false);
  const lastStoredDraft = useRef(storedDraft);
  const startedRef = useRef(false);
  useEffect(() => {
    if (storedDraft === lastStoredDraft.current) return;
    lastStoredDraft.current = storedDraft;
    // A failed write leaves the stored draft reference unchanged, so local
    // unsaved typing remains available to retry. External updates are loaded.
    if (storedDraft) setDraft(storedDraft);
  }, [storedDraft]);

  const alreadyClaimed = draft && store.state.projects.find((project) => project.id === draft.id);

  const update = (changes: Partial<Draft>) => {
    if (!draft || store.blocked || alreadyClaimed || startedRef.current) return;
    const next = { ...draft, ...changes };
    setDraft(next);
    setLocalError("");
    store.commit((state) => updateDraft(state, next, lastStoredDraft.current!));
  };
  const claim = () => {
    if (!draft || store.blocked || alreadyClaimed || startedRef.current) return;
    setClaimAttempted(true);
    try {
      const currentProfile = readPublisherProfile();
      if (currentProfile.error || !currentProfile.publisher) {
        setLocalError(currentProfile.error || "No active publisher profile is available. Drafting has not started.");
        return;
      }
      const issue = planError(draft);
      if (issue) { setLocalError(issue); return; }
      const claimedDraft = { ...draft, publisherId: currentProfile.publisher.id };
      const committed = store.commit((state) => startDrafting(state, claimedDraft, lastStoredDraft.current!));
      if (committed) { startedRef.current = true; navigate(`/content/${encodeURIComponent(draft.id)}`); }
    } catch (error) { setLocalError(error instanceof Error ? error.message : "Drafting could not be started."); }
  };
  if (alreadyClaimed) return <main className="hd-content-main"><section className="hd-content-empty" role="status">
    <h2>This piece has already moved on.</h2>
    <p>Another tab started this piece. The stale gathering draft cannot be edited or started again.</p>
    <button className="hd-primary-button" onClick={() => navigate(`/content/${encodeURIComponent(alreadyClaimed.id)}`)}>View current piece</button>
    <button className="hd-secondary-button" onClick={() => navigate("/content")}>Return to My Content</button>
  </section></main>;
   if (!draft || !storedDraft) return <main className="hd-content-main">{store.blocked
    ? <section className="hd-content-empty" role="alert"><h2>Draft storage is blocked.</h2><p>The browser could not load or initialize a project draft. No draft was created or overwritten.</p><button className="hd-secondary-button" onClick={() => navigate("/content")}>Return to My Content</button></section>
     : <section className="hd-content-empty"><h2>This draft is no longer available.</h2><p>It may have been deleted in another tab. No piece was created or restored.</p><button className="hd-secondary-button" onClick={() => navigate("/content")}>Return to My Content</button></section>}</main>;
  const issue = claimAttempted ? localError || planError(draft) : "";
  return <main className="hd-content-main">
    <header className="hd-page-head">
      <button className="hd-breadcrumb" onClick={() => navigate(returnTo || "/content")}>{returnTo ? "← Back to hotel" : "← My Content"}</button>
      <p className="hd-eyebrow">New publisher project</p><h1>Plan a piece.</h1>
      <p>Select hotels and shape your idea. Changes are saved in this browser as you work; a title is optional. Start drafting confirms your selection and requires a valid purpose, selected hotels, planned publication date, and existing publisher profile. Saved Hotels remain separate bookmarks.</p>
    </header>
    <ContentStages stage="gathering" />
    <div className="hd-content-layout">
      <section className="hd-content-panel">
         <div className="hd-content-step"><div><h2>Set the brief</h2><p>Capture the idea in whatever shape it has today; a title is optional.</p></div></div>
          <PurposeFields purpose={draft.purpose} onChange={(purpose) => update({ purpose })} disabled={store.blocked} requiredToClaim />
         <details className="hd-optional-title"><summary>Add a working title (optional)</summary><label className="hd-content-field"><span>Project title</span><input aria-label="Project title" disabled={store.blocked} value={draft.title} maxLength={140} onChange={(event) => update({ title: event.target.value })} placeholder="A working headline or editorial focus" /><small>Optional. The piece can appear under its purpose and hotels instead.</small></label></details>
         <label className="hd-content-field"><span>Expected publication date <b>Required to start drafting</b></span><input disabled={store.blocked} type="date" value={draft.expectedDate} onChange={(event) => update({ expectedDate: event.target.value })} /><small>The planned date the article will be live.</small></label>
      </section>
      <section className="hd-content-panel hd-content-hotels">
         <div className="hd-content-step"><div><h2>Selected hotels</h2><p>Required to start drafting. Choose hotels deliberately for this piece. Browse Saved Hotels as a source, not a bundle to import. Additions here do not alter bookmarks.</p></div></div>
           <HotelPicker history={history} initialCriteria={returnTo ? criteriaFromParams(new URLSearchParams(returnTo.split("?")[1] ?? "")) : undefined} hotelIds={draft.hotelIds} purpose={draft.purpose} onChange={(hotelIds) => update({ hotelIds })} savedIds={savedIds} onSave={onSave} selectionDisabled={store.blocked} validationEnabled={claimAttempted} />
      </section>
    </div>
    <div className="hd-content-submit">
      {issue && <p className="hd-content-validation" role="status">{issue}</p>}
      <button className="hd-primary-button" disabled={store.blocked} onClick={claim}>Start drafting</button>
      <p>Confirms the hotel selection and moves this piece to In progress in one saved change. It does not reserve hotels or notify a publisher.</p>
    </div>
  </main>;
}

function PurposeFields({ purpose, onChange, title = "Main purpose", disabled = false, requiredToClaim = false }: { purpose: Purpose; onChange: (purpose: Purpose) => void; title?: string; disabled?: boolean; requiredToClaim?: boolean }) {
  return <fieldset className="hd-purpose-fieldset">
    <legend>Choose the option that best describes the main purpose of your piece.{requiredToClaim && <span className="hd-required-claim"> Required to start drafting.</span>}</legend>
    {contentTypes.map((item) => <label className={`hd-purpose-option ${purpose.type === item.id ? "is-selected" : ""}`} key={item.id}>
      <input disabled={disabled} type="radio" name={`${title.replaceAll(" ", "-")}-purpose`} value={item.id} checked={purpose.type === item.id} onChange={() => onChange({ type: item.id as ContentType, other: item.id === "other" ? purpose.other : "" })} />
      <span className="hd-radio-custom" aria-hidden="true" />
      <span className="hd-purpose-copy"><strong>{item.name}</strong><small>{item.helper}</small></span>
    </label>)}
    {purpose.type === "other" && <label className="hd-content-field hd-other-field"><span>Describe the main purpose</span><input disabled={disabled} value={purpose.other} maxLength={180} onChange={(event) => onChange({ ...purpose, other: event.target.value })} placeholder="A specific purpose not covered above" /></label>}
  </fieldset>;
}

function HotelPicker({ hotelIds, history, purpose, onChange, savedIds, onSave, selectionDisabled = false, validationEnabled = true, initialCriteria }: {
  hotelIds: string[];
  history: CoverageHistory;
  purpose: Purpose;
  onChange: (ids: string[]) => void;
  savedIds: string[];
  onSave: (id: string) => void;
  selectionDisabled?: boolean;
  validationEnabled?: boolean;
  initialCriteria?: SearchCriteria;
}) {
  const [criteria, setCriteria] = useState<SearchCriteria>({ topic: initialCriteria?.topic, destination: initialCriteria?.destination });
  const [savedOnly, setSavedOnly] = useState(false);
  const [inspectedHotel, setInspectedHotel] = useState("");
  const available = useMemo(() => searchHotels(criteria).filter((result) => !savedOnly || savedIds.includes(result.hotel.id)), [criteria, savedOnly, savedIds]);
  const selectedHotels = hotelIds.map((id) => hotels.find((hotel) => hotel.id === id)).filter((hotel): hotel is typeof hotels[number] => Boolean(hotel));
  const guidance = purpose.type === "review" ? "Hotel Review: choose exactly one hotel."
    : purpose.type === "comparison" || purpose.type === "list" ? `${contentTypes.find((item) => item.id === purpose.type)?.name}: choose at least two hotels.`
    : purpose.type ? `${contentTypes.find((item) => item.id === purpose.type)?.name}: choose at least one hotel.`
    : "Choose a purpose to see the hotel-selection guidance.";
  const issue = purpose.type ? hotelError(purpose, hotelIds) : hotelIds.length ? "Choose a purpose to validate this hotel selection." : "";
  const toggle = (id: string) => onChange(hotelIds.includes(id) ? hotelIds.filter((item) => item !== id) : [...hotelIds, id]);
  return <div className="hd-picker">
    <p className="hd-fictional-note">Hotel names, locations, overviews, and topic facts are fictional illustrative data. No compatibility or eligibility is implied.</p>
    <div className="hd-selection-summary">
      <div><strong>{hotelIds.length} selected hotels</strong><span>{hotelIds.length ? "Selected hotels stay with this piece as you change searches." : "Select hotels from the results below; bookmarks are never added automatically."}</span></div>
      {selectedHotels.length > 0 && <ul>{selectedHotels.map((hotel) => <li key={hotel.id}><div><span>{hotel.name}</span><CoverageNotice hotelId={hotel.id} history={history} reminder /></div><button type="button" disabled={selectionDisabled} onClick={() => toggle(hotel.id)} aria-label={`Remove ${hotel.name} from project`}>Remove</button></li>)}</ul>}
    </div>
    <p className="hd-hotel-guidance">{guidance}</p>
    {(validationEnabled || (hotelIds.length > 0 && purpose.type !== "")) && issue && <p className="hd-content-validation hd-hotel-error" role="status">{issue}</p>}
    <UniversalSearch initialValue="" onSearch={setCriteria} />
    <div className="hd-picker-filters" aria-label="Filter hotel results">
      <div className="hd-picker-filter">
        <label className="hd-content-field"><span>Topic</span><select value={criteria.topic ?? ""} onChange={(event) => setCriteria((current) => ({ ...current, topic: event.target.value || undefined }))}>
          <option value="">All topics</option>{topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.name}</option>)}
        </select></label>
        {criteria.topic && <button type="button" className="hd-filter-clear" onClick={() => setCriteria((current) => ({ ...current, topic: undefined }))}>Clear topic</button>}
      </div>
      <div className="hd-picker-filter">
        <label className="hd-content-field"><span>Destination</span><select value={criteria.destination ?? ""} onChange={(event) => setCriteria((current) => ({ ...current, destination: event.target.value || undefined }))}>
          <option value="">All destinations</option>{destinations.map((destination) => <option key={destination.id} value={destination.id}>{destination.name}</option>)}
        </select></label>
        {criteria.destination && <button type="button" className="hd-filter-clear" onClick={() => setCriteria((current) => ({ ...current, destination: undefined }))}>Clear destination</button>}
      </div>
    </div>
    <div className="hd-picker-tools">
      <label className="hd-saved-toggle"><input type="checkbox" checked={savedOnly} onChange={(event) => setSavedOnly(event.target.checked)} /> Browse saved hotels only</label>
      <span>{available.length} {available.length === 1 ? "result" : "results"}</span>
    </div>
    {savedOnly && savedIds.length === 0 ? <div className="hd-picker-empty"><strong>No saved hotels yet.</strong><p>Save hotels while exploring, or turn off this filter to browse the full collection.</p></div> : available.length ? <div className="hd-picker-results">
      {available.map((result) => <article className="hd-picker-result" key={result.hotel.id}>
         <ResultCard result={result} history={history} saved={savedIds.includes(result.hotel.id)} onSave={() => onSave(result.hotel.id)} onOpen={() => setInspectedHotel(result.hotel.id)} />
        <div className="hd-picker-result-actions">
          <button type="button" disabled={selectionDisabled} className={hotelIds.includes(result.hotel.id) ? "hd-selected-button" : "hd-picker-add"} aria-pressed={hotelIds.includes(result.hotel.id)} onClick={() => toggle(result.hotel.id)}>{hotelIds.includes(result.hotel.id) ? "Remove from project" : "Add to project"}</button>
          <details className="hd-context-details" open={inspectedHotel === result.hotel.id} onToggle={(event) => setInspectedHotel(event.currentTarget.open ? result.hotel.id : "")}><summary>Inspect full hotel context</summary>
            <div className="hd-inline-hotel-context">
              <h3>{result.hotel.name}</h3>
              <p className="hd-inline-location">{[result.hotel.city, result.hotel.region, result.hotel.country].filter((part, index, all) => part && all.indexOf(part) === index).join(", ")}</p>
              <h4>Overview</h4><p>{result.hotel.overview}</p>
              <h4>Topic facts</h4>
              {topics.flatMap((topic) => {
                const association = searchHotels({ hotelId: result.hotel.id, topic: topic.id })[0]?.association;
                return association ? [<div className="hd-inline-fact" key={topic.id}><strong>{topic.name}</strong><p>{association.differentiatingFact}</p><small>{association.source.label} · {association.source.note} · Illustrative, not verified</small></div>] : [];
              })}
              <h4>Destinations</h4><p>{result.hotel.destinationIds.map((id) => destinations.find((destination) => destination.id === id)?.name).filter(Boolean).join(", ") || "No destination context listed."}</p>
            </div>
          </details>
        </div>
      </article>)}
    </div> : <div className="hd-picker-empty"><strong>No hotels match this search.</strong><p>Change the search to browse another topic, destination, hotel, or combined suggestion. Your selection remains unchanged.</p></div>}
  </div>;
}

function ProjectDetail({ project, store, history, savedIds, onSave, navigate }: {
  project: Project;
  store: LocalContentStore;
  history: CoverageHistory;
  savedIds: string[];
  onSave: (id: string) => void;
  navigate: (path: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [startingError, setStartingError] = useState("");
  const [finalPurpose, setFinalPurpose] = useState<Purpose>({ ...project.purpose });
  const [typeEditing, setTypeEditing] = useState(false);
  const purposeBeforeEdit = useRef<Purpose>({ ...project.purpose });
  const typeControl = useRef<HTMLButtonElement>(null);
  const [finalHotelIds, setFinalHotelIds] = useState<string[]>(project.hotelIds);
  const [url, setUrl] = useState("");
  const [actualDate, setActualDate] = useState("");
  const [finishError, setFinishError] = useState("");
  const [publicationOpen, setPublicationOpen] = useState(true);
  const [publicationRevision, setPublicationRevision] = useState(project);
  const transitionedRef = useRef<Project["status"] | null>(null);
  useEffect(() => {
    // Starting a legacy piece creates a new drafting snapshot. Later plan
    // changes must not refresh the snapshot or selections behind an open form.
    setPublicationRevision(project);
    setFinalPurpose({ ...project.purpose });
    setFinalHotelIds([...project.hotelIds]);
  }, [project.status]);
  const stalePublication = JSON.stringify(project) !== JSON.stringify(publicationRevision);
  const staleMessage = "This piece changed since you began. Your publication edits are still here, but cannot be saved against the old plan. Cancel publication, review the current plan, and reopen Record publication.";
  const openPublication = () => {
    // Reopening must use persisted data even before a queued storage event arrives.
    const latest = store.refresh();
    const persisted = latest.state.projects.find((item) => item.id === project.id);
    if (latest.blocked || !persisted || persisted.status !== "in-progress") return;
    setPublicationRevision(persisted);
    setFinalPurpose({ ...persisted.purpose });
    setFinalHotelIds([...persisted.hotelIds]);
    setTypeEditing(false);
    setUrl("");
    setActualDate("");
    setFinishError("");
    setPublicationOpen(true);
  };
  const latestEvent = project.history[project.history.length - 1];
  const start = () => {
    if (store.blocked || transitionedRef.current === "in-progress") return;
    setStartingError("");
    const profile = readPublisherProfile();
    const issue = profile.error || (!profile.publisher ? "An existing publisher profile is required to start drafting." : "") || planError(project);
    if (issue) { setStartingError(issue); return; }
    if (!store.commit((state) => transitionProject(state, project.id, "in-progress", undefined, undefined, project))) {
      setStartingError(store.error || "The project could not be started. No status change was committed.");
    } else transitionedRef.current = "in-progress";
  };
  const finish = () => {
    if (store.blocked || transitionedRef.current === "finished") return;
    if (stalePublication) { setFinishError(staleMessage); return; }
    const publication: Publication = { purpose: finalPurpose, hotelIds: finalHotelIds, url, actualDate };
    const validation = publicationError(publication);
    if (validation) { setFinishError(validation); return; }
    setFinishError("");
    if (!store.commit((state) => transitionProject(state, project.id, "finished", publication, undefined, publicationRevision))) {
       setFinishError("Publication was not committed. Your edits are still here. If the piece changed, cancel publication, review the current plan, and reopen Record publication; otherwise retry when storage is available.");
    } else transitionedRef.current = "finished";
  };
  return <main className="hd-content-main">
    <header className="hd-page-head">
      <button className="hd-breadcrumb" onClick={() => navigate("/content")}>← My Content</button>
      <p className="hd-eyebrow">{publisherName(project.publisherId)} · publisher preview</p>
      <h1>{contentTitle(project)}</h1>
      <p>Owned by <strong>{publisherName(project.publisherId)}</strong> in this browser. Current status: <StatusBadge status={project.status} />.</p>
    </header>
    <ContentStages stage={contentStage(project.status)} />
    {project.status === "in-progress" && <p className="hd-content-small">The hotel selection is decided and the article is being drafted. Explicit plan edits remain available; saving edits does not change this stage or publish the piece.</p>}
    <section className="hd-project-overview">
      <div className="hd-overview-title"><div><p className="hd-eyebrow">Current plan</p><h2>{purposeLabel(project.purpose)}</h2></div><StatusBadge status={project.status} /></div>
      {isOverdue(project) && <p className="hd-overdue-banner" role="status">Planned publication date passed · {dateLabel(project.expectedDate)}</p>}
      <div className="hd-project-facts">
        <div><span>Preview publisher</span><strong>{publisherName(project.publisherId)}</strong></div>
        <div><span>Expected publication</span><strong className={isOverdue(project) ? "hd-overdue" : ""}>{dateLabel(project.expectedDate)}{isOverdue(project) ? " · overdue" : ""}</strong></div>
        <div><span>Hotels in current plan</span><strong>{project.hotelIds.map(hotelName).join(" · ")}</strong></div>
        <div><span>Original confirmed purpose</span><strong>{purposeLabel(project.claimedPurpose)}</strong></div>
        <div><span>Original confirmed hotels</span><strong>{project.claimedHotelIds.map(hotelName).join(" · ")}</strong></div>
      </div>
      <div className="hd-project-timeline"><h3>Project history</h3><ol>{project.history.map((event) => <li key={event.status}><span className="hd-timeline-dot" /><span><strong>{event.status === "claimed" ? "Selection confirmed" : statusName(event.status)}</strong><time dateTime={event.at}>{timeLabel(event.at)}</time></span></li>)}</ol><p>Last recorded: {latestEvent ? timeLabel(latestEvent.at) : "Not available"}</p></div>
      {project.status === "claimed" && <p className="hd-content-small">This earlier gathering piece retains its original local commitment and coverage history. Start drafting when the hotels are decided.</p>}
    </section>

    {editing && project.status !== "finished" ? <PlanEditor project={project} store={store} history={history} savedIds={savedIds} onSave={onSave} onClose={() => setEditing(false)} /> : null}

    {project.status === "finished" && project.publication ? <section className="hd-published-panel">
      <p className="hd-eyebrow">Publication record</p><h2>Published details</h2>
      <div className="hd-project-facts hd-published-facts">
        <div><span>Original confirmed purpose</span><strong>{purposeLabel(project.claimedPurpose)}</strong></div>
        <div><span>Current planned purpose</span><strong>{purposeLabel(project.purpose)}</strong></div>
        <div><span>Published purpose</span><strong>{purposeLabel(project.publication.purpose)}</strong></div>
        <div><span>Expected publication date</span><strong>{dateLabel(project.expectedDate)}</strong></div>
        <div><span>Actual publication date</span><strong>{dateLabel(project.publication.actualDate)}</strong></div>
        <div><span>Published hotel context</span><strong>{project.publication.hotelIds.map(hotelName).join(" · ")}</strong></div>
      </div>
      <a className="hd-publication-link" href={project.publication.url} target="_blank" rel="noreferrer">Open final published content ↗</a>
      <p className="hd-content-small">The URL and publication details were entered for this local preview; they are not independently verified.</p>
    </section> : null}

    {project.status === "in-progress" && publicationOpen && !editing && <section className="hd-finish-panel">
      <p className="hd-eyebrow">Final publication</p><h2>Record the published piece.</h2>
      <p>Record the live article’s URL and publication date. Content type and hotels are carried over from this piece; adjust them only if needed. Mark as published saves the record and completes this piece; this action cannot be undone here.</p>
      <div className="hd-finish-fields">
        <label className="hd-content-field"><span>Published-content URL</span><input disabled={store.blocked} type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://publisher.example/story" /><small>Enter the final public HTTP(S) URL.</small></label>
        <label className="hd-content-field"><span>Actual publication date</span><input disabled={store.blocked} type="date" max={localToday()} value={actualDate} onChange={(event) => setActualDate(event.target.value)} /><small>Enter the date the piece was actually published; it cannot be in the future.</small></label>
      </div>
      <div className="hd-publication-type">
        <div className="hd-publication-type-summary"><div><span>Content type</span><strong>{purposeLabel(finalPurpose)}</strong></div>
          <button ref={typeControl} type="button" className="hd-secondary-button" disabled={store.blocked} aria-expanded={typeEditing} aria-controls="publication-type-editor" onClick={() => {
            if (!typeEditing) { purposeBeforeEdit.current = { ...finalPurpose }; setTypeEditing(true); }
          }}>Change content type</button>
        </div>
        {typeEditing && <div id="publication-type-editor">
          <PurposeFields purpose={finalPurpose} onChange={setFinalPurpose} title="Final purpose" disabled={store.blocked} />
          <div className="hd-entry-actions">
            <button type="button" className="hd-secondary-button" disabled={store.blocked} onClick={() => {
              const issue = purposeError(finalPurpose) || hotelError(finalPurpose, finalHotelIds);
              if (issue) { setFinishError(issue); return; }
              setTypeEditing(false); setFinishError(""); typeControl.current?.focus();
            }}>Done changing content type</button>
            <button type="button" className="hd-secondary-button" onClick={() => {
              setFinalPurpose({ ...purposeBeforeEdit.current }); setTypeEditing(false); setFinishError(""); typeControl.current?.focus();
            }}>Cancel content type change</button>
          </div>
        </div>}
      </div>
      <div className="hd-final-hotels"><h3>Hotels actually covered</h3><p>The piece’s hotels are preselected. Adjust if needed; the plan and original selection stay unchanged.</p><HotelPicker history={history} hotelIds={finalHotelIds} purpose={finalPurpose} onChange={setFinalHotelIds} savedIds={savedIds} onSave={onSave} selectionDisabled={store.blocked} /></div>
      {(stalePublication || finishError) && <p className="hd-content-validation" role="alert">{stalePublication ? staleMessage : finishError}</p>}
      <div className="hd-entry-actions"><button className="hd-primary-button" disabled={store.blocked} onClick={finish}>Mark as published</button>
      <button className="hd-secondary-button" onClick={() => { setPublicationOpen(false); setTypeEditing(false); setFinalPurpose({ ...project.purpose }); setUrl(""); setActualDate(""); setFinalHotelIds([...project.hotelIds]); setFinishError(""); }}>Cancel publication</button></div>
    </section>}
    {project.status === "in-progress" && !publicationOpen && !editing && <button className="hd-primary-button" disabled={store.blocked} onClick={openPublication}>Record publication</button>}

    <div className="hd-project-actions">
      {project.status !== "finished" && <button className="hd-secondary-button" disabled={store.blocked} onClick={() => { setPublicationOpen(false); setTypeEditing(false); setEditing((value) => !value); }}>{editing ? "Close plan editor" : "Edit unfinished plan"}</button>}
      {project.status === "claimed" && !editing && <button className="hd-primary-button" disabled={store.blocked} onClick={start}>Start drafting</button>}
      {startingError && <p className="hd-content-validation" role="alert">{startingError}</p>}
    </div>
  </main>;
}

function PlanEditor({ project, store, history, savedIds, onSave, onClose }: {
  project: Project;
  store: LocalContentStore;
  history: CoverageHistory;
  savedIds: string[];
  onSave: (id: string) => void;
  onClose: () => void;
}) {
  const [plan, setPlan] = useState<Plan>({ title: project.title, purpose: project.purpose, hotelIds: project.hotelIds, expectedDate: project.expectedDate });
  const [editingRevision] = useState(project);
  const [error, setError] = useState("");
  const update = (changes: Partial<Plan>) => setPlan((current) => ({ ...current, ...changes }));
  const save = () => {
    const issue = planError(plan);
    if (issue) { setError(issue); return; }
    setError("");
    if (store.commit((state) => editProject(state, project.id, plan, editingRevision))) onClose();
    else setError(store.error || "The plan was not saved. Retry when storage is available.");
  };
  return <section className="hd-plan-editor">
    <p className="hd-eyebrow">Edit current plan</p><h2>Revise the unfinished plan.</h2>
    <p>Original confirmed purpose and hotels remain preserved in project history. Saving these explicit edits does not change the stage or publish the piece.</p>
    <label className="hd-content-field"><span>Project title</span><input disabled={store.blocked} value={plan.title} onChange={(event) => update({ title: event.target.value })} /></label>
    <label className="hd-content-field"><span>Expected publication date</span><input disabled={store.blocked} type="date" value={plan.expectedDate} onChange={(event) => update({ expectedDate: event.target.value })} /><small>The planned date the article will be live.</small></label>
    <PurposeFields purpose={plan.purpose} onChange={(purpose) => update({ purpose })} disabled={store.blocked} />
    <HotelPicker history={history} hotelIds={plan.hotelIds} purpose={plan.purpose} onChange={(hotelIds) => update({ hotelIds })} savedIds={savedIds} onSave={onSave} selectionDisabled={store.blocked} />
    {error && <p className="hd-content-validation" role="alert">{error}</p>}
    <div className="hd-project-actions"><button className="hd-primary-button" disabled={store.blocked} onClick={save}>Save plan changes</button><button className="hd-secondary-button" onClick={onClose}>Cancel</button></div>
  </section>;
}
