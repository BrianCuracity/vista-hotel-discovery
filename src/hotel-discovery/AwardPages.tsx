import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useAwards } from "./useAwards";
import { useCuratedInterest } from "./CuratedInterest";
import { curatedOpportunities, publishingBrands } from "./curatedOpportunities";
import { readPublisherProfile } from "./publisherProfile";
import { dateLabel, deadlineLabel, type AwardArticle } from "./awardModel";
import "./awarded-activation.css";

type Navigate = (path: string) => void;

function opportunityFor(id: string) {
  return curatedOpportunities.find((opportunity) => opportunity.id === id);
}

function opportunityPath(id: string, brandId: string) {
  const opportunity = opportunityFor(id);
  if (!opportunity) return "/interested";
  return `/hotels/${encodeURIComponent(opportunity.id.split(":")[0])}?${new URLSearchParams({ topic: opportunity.topicId, brand: brandId })}`;
}

function awardPath(id: string) {
  return `/content/${encodeURIComponent(id)}`;
}

function useAwardScope() {
  const profile = readPublisherProfile();
  const interest = useCuratedInterest();
  const brand = publishingBrands.find((item) => item.id === interest.activeBrandId);
  return { profile, interest, brand };
}

function Notice({ children, kind = "note" }: { children: ReactNode; kind?: "note" | "error" | "blocked" }) {
  return <p className={`award-notice award-notice-${kind}`} role={kind === "error" || kind === "blocked" ? "alert" : "note"}>{children}</p>;
}

function Dates({ article }: { article: AwardArticle }) {
  return <dl className="award-dates">
    <div><dt>Awarded</dt><dd>{dateLabel(article.awardedOn)}</dd></div>
    <div><dt>Work window</dt><dd>{dateLabel(article.windowStart)} – {dateLabel(article.dueOn)}</dd></div>
    <div><dt>Final due</dt><dd>{dateLabel(article.dueOn)}</dd></div>
  </dl>;
}

function statusLabel(status: AwardArticle["status"]) {
  if (status === "published") return "Publication recorded";
  if (status === "in-progress") return "In progress";
  return "Awarded";
}

export function AwardNotification({ navigate }: { navigate: Navigate }) {
  const { articles, blocked } = useAwards();
  const unopened = articles.filter((article) => article.status !== "published" && !article.opened);
  if (blocked) return <aside className="award-notification award-notification-error" role="alert"><strong>Award notifications unavailable.</strong><span>Demo records could not be read.</span></aside>;
  if (!unopened.length) return null;
  return <aside className="award-notification" aria-label="Simulated Curacity award notifications">
    <span className="award-notification-mark" aria-hidden="true">!</span>
    <div className="award-notification-copy">
      <strong>Simulated Curacity award</strong>
      <span>{unopened.length === 1 ? "A new award is waiting" : `${unopened.length} new awards are waiting`} · demo only</span>
    </div>
    <button type="button" className="award-notification-action" onClick={() => navigate(awardPath(unopened[0].id))}>
      View award <span aria-hidden="true">↗</span>
    </button>
  </aside>;
}

export function AwardEntry({ navigate }: { navigate: Navigate }) {
  const { articles, award, blocked, error } = useAwards();
  const { profile, interest, brand } = useAwardScope();
  const [selected, setSelected] = useState("");
  const [feedback, setFeedback] = useState("");
  const available = useMemo(() => curatedOpportunities.filter((opportunity) =>
    brand?.topics.includes(opportunity.topicId) && interest.selected.includes(opportunity.id) &&
    !articles.some(article => article.opportunityIds.includes(opportunity.id))
  ), [brand, interest.selected, articles]);
  const disabled = blocked || !!interest.error || !profile.publisher || !brand || !available.length;

  const simulateAward = () => {
    setFeedback("");
    if (!selected) {
      setFeedback("Choose one interested hotel topic first.");
      return;
    }
    const articleId = award(selected);
    if (!articleId) {
      setFeedback("The demo award could not be created. Check the award store status and try again.");
      return;
    }
    navigate(awardPath(articleId));
  };

  return <main className="hd-shell award-page award-entry">
    <header className="hd-page-head award-page-head">
      <button className="hd-breadcrumb" type="button" onClick={() => navigate("/content?view=workspace")}>← Back to activation workspace</button>
      <p className="hd-eyebrow">Award-led work · demonstration</p>
      <h1>Start with a hotel topic.</h1>
      <p>Choose one of your saved interests to simulate an award. No questionnaire, title, or publisher selection is needed.</p>
    </header>
    <section className="award-entry-card" aria-labelledby="award-entry-title">
      <div className="award-entry-intro">
        <span className="award-index" aria-hidden="true">01</span>
        <div><p className="hd-eyebrow">One editorial assignment</p><h2 id="award-entry-title">Your interested topics</h2>
          <p>{brand ? `Scoped to ${profile.publisher?.name ?? "your publisher"} · ${brand.name}.` : "Your active publishing brand is unavailable."} Choose a single topic to make a demo award.</p>
        </div>
      </div>
      {profile.error && <Notice kind="error">{profile.error} Awards cannot be scoped without a publisher profile.</Notice>}
      {interest.error && <Notice kind="error">{interest.error}</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      {blocked && <Notice kind="blocked">Award data is unavailable. Existing records have not been changed.</Notice>}
      {!brand && <Notice kind="blocked">No active publishing brand is available.</Notice>}
      {brand && !profile.publisher && !profile.error && <Notice kind="blocked">A publisher profile is required before a demo award can be created.</Notice>}
      {available.length ? <fieldset className="award-choice-list" disabled={disabled}>
        <legend>Select one interested hotel topic</legend>
        {available.map((opportunity, index) => <label className={`award-choice${selected === opportunity.id ? " is-selected" : ""}`} key={opportunity.id}>
          <input type="radio" name="award-interest" value={opportunity.id} checked={selected === opportunity.id} onChange={() => { setSelected(opportunity.id); setFeedback(""); }} />
          <span className="award-choice-number">{String(index + 1).padStart(2, "0")}</span>
          <span className="award-choice-copy"><strong>{opportunity.topic}</strong><span>{opportunity.hotel} · {opportunity.city}</span></span>
          <span className="award-choice-arrow" aria-hidden="true">↗</span>
        </label>)}
      </fieldset> : !interest.error && brand && <section className="award-empty">
        <p className="hd-eyebrow">No eligible interests</p>
        <h2>Start by exploring a topic.</h2>
        <p>Save an interest for {brand.name} in Curacity discovery. Interests are not assignments; this demo award must be created explicitly here.</p>
        <button className="hd-secondary-button" type="button" onClick={() => navigate("/interested")}>Browse interested topics</button>
      </section>}
      {available.length > 0 && <div className="award-entry-footer">
        <p className="award-timing">The target publication window is 14–21 calendar days after the award date. Reloading never resets it. Independent-award grouping is deferred.</p>
        <button type="button" className="hd-primary-button award-primary" disabled={disabled || !selected} onClick={simulateAward}>Simulate Curacity award</button>
      </div>}
      {feedback && <Notice kind="error">{feedback}</Notice>}
      <p className="award-prototype-note">Demo only. No real assignment, payment, notification, or email is sent. One article is one payable deliverable, regardless of the number of hotels; no payment is executed here.</p>
    </section>
  </main>;
}

export function AwardWorkspace({ navigate, published }: { navigate: Navigate; published: boolean }) {
  const { articles, blocked, error } = useAwards();
  const { profile, interest, brand } = useAwardScope();
  const visible = articles.filter((article) => (article.status === "published") === published);
  const disabled = blocked || !!interest.error || !profile.publisher;

  return <main className="hd-content-main award-page award-workspace">
    <header className="hd-page-head award-page-head">
      <p className="hd-eyebrow">{published ? "Published award work" : "Awarded work"}</p>
      <h1>{published ? "Awarded publications" : "My award workspace"}</h1>
      <p>{published ? "Records of publication URLs submitted for a simulated award." : "A focused view of work awarded to your active publisher and brand."}</p>
    </header>
    <nav className="hd-activation-areas" aria-label="Activation areas">
      <button type="button" aria-current={published ? "page" : undefined} onClick={() => navigate("/content")}>My Activations <span className="hd-count">{articles.filter(article => article.status === "published").length}</span></button>
      <button type="button" aria-current={!published ? "page" : undefined} onClick={() => navigate("/content?view=workspace")}>My Activation Workspace <span className="hd-count">{articles.filter(article => article.status !== "published").length}</span></button>
    </nav>
    <div className="award-toolbar">
      <div className="award-scope"><span>Publisher</span><strong>{profile.publisher?.name ?? "Unavailable"}</strong><i aria-hidden="true">/</i><span>Brand</span><strong>{brand?.name ?? "Unavailable"}</strong></div>
      <button type="button" className="hd-primary-button award-primary" disabled={disabled} onClick={() => navigate("/content/new")}>Choose an interest</button>
    </div>
    {profile.error && <Notice kind="error">{profile.error}</Notice>}
    {interest.error && <Notice kind="error">{interest.error}</Notice>}
    {error && <Notice kind="error">{error}</Notice>}
    {blocked && <Notice kind="blocked">Award records are temporarily unavailable. Please try again later.</Notice>}
    {!profile.publisher && !profile.error && <Notice kind="blocked">A publisher profile is required to view scoped award records.</Notice>}
    {!blocked && profile.publisher && <section className="award-record-list" aria-label={published ? "Published award records" : "Awarded and active records"}>
      {visible.length ? visible.map((article) => {
        const opportunities = article.opportunityIds.map(opportunityFor).filter((item): item is NonNullable<ReturnType<typeof opportunityFor>> => Boolean(item));
        const lead = opportunities[0];
        return <article className={`award-record award-record-${article.status}`} key={article.id}>
          <button type="button" className="award-record-open" onClick={() => navigate(awardPath(article.id))} aria-label={`Open ${lead?.topic ?? "hotel topic"} award`}>
            <div className="award-record-heading">
              <span className={`award-status award-status-${article.status}`}>{statusLabel(article.status)}</span>
              <span className="award-deadline">{deadlineLabel(article)}</span>
              <span className="award-simulated">Simulated · demo only</span>
            </div>
            <h2>{lead?.topic ?? "Hotel topic award"}</h2>
            <p className="award-record-hotels">{opportunities.map((item) => `${item.hotel} · ${item.city}`).join(" / ") || "Topic details unavailable"}</p>
            <Dates article={article} />
            <span className="award-record-cta">{published ? "Review publication record" : "Open award details"} <span aria-hidden="true">↗</span></span>
          </button>
          {article.status !== "published" && !article.opened && <span className="award-unopened">New · not opened</span>}
        </article>;
      }) : <section className="award-empty">
        <p className="hd-eyebrow">{published ? "Publication records" : "A clear beginning"}</p>
        <h2>{published ? "No award publications yet." : "No simulated awards yet."}</h2>
        <p>{published ? "When you submit a live article URL for an award, its publication record will appear here." : "Your interests never create assignments automatically. Select one and explicitly simulate an award when you are ready."}</p>
        {!published && <button className="hd-primary-button award-primary" type="button" disabled={disabled} onClick={() => navigate("/content/new")}>Choose an interest</button>}
      </section>}
    </section>}
    <p className="award-prototype-note">One awarded article represents one payable deliverable, even when it covers multiple hotels. This prototype does not calculate or execute payments.</p>
  </main>;
}

export function AwardDetail({ id, navigate }: { id: string; navigate: Navigate }) {
  const { articles, blocked, error, open, complete } = useAwards();
  const { profile } = useAwardScope();
  const article = articles.find((item) => item.id === id);
  const [url, setUrl] = useState("");
  const [formError, setFormError] = useState("");
  const [feedback, setFeedback] = useState("");
  if (blocked) return <main className="hd-shell award-page"><header className="hd-page-head"><p className="hd-eyebrow">Award details</p><h1>Work is unavailable.</h1></header><Notice kind="blocked">Award records could not be read. Please retry when the store is available.</Notice><button type="button" className="hd-secondary-button" onClick={() => navigate("/content?view=workspace")}>Back to workspace</button></main>;
  if (profile.error) return <main className="hd-shell award-page"><header className="hd-page-head"><p className="hd-eyebrow">Award details</p><h1>Could not load this award.</h1></header><Notice kind="error">{profile.error}</Notice><button type="button" className="hd-secondary-button" onClick={() => navigate("/content?view=workspace")}>Back to workspace</button></main>;
  if (!article || !profile.publisher || article.publisherId !== profile.publisher.id) return <main className="hd-shell award-page"><header className="hd-page-head"><p className="hd-eyebrow">Award details</p><h1>This award is unavailable.</h1><p>The record may no longer exist or may not belong to the active publisher.</p></header><button type="button" className="hd-secondary-button" onClick={() => navigate("/content?view=workspace")}>Back to workspace</button></main>;

  const opportunities = article.opportunityIds.map(opportunityFor).filter((item): item is NonNullable<ReturnType<typeof opportunityFor>> => Boolean(item));

  const begin = () => {
    const opened = open(article);
    setFeedback(opened ? "Award opened. Your work is now marked in progress." : "The award could not be opened. Please return to the workspace and try again.");
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    setFeedback("");
    let parsed: URL;
    try { parsed = new URL(url.trim()); }
    catch { setFormError("Enter a complete article URL beginning with https:// or http://."); return; }
    if (!["http:", "https:"].includes(parsed.protocol) || !parsed.hostname) {
      setFormError("Enter a valid HTTP(S) article URL.");
      return;
    }
    const success = complete(article, parsed.toString());
    if (success) {
      setUrl("");
      setFeedback("Publication URL recorded. This record does not publish the article for you.");
    } else {
      setFormError("This URL could not be recorded. It may already be attached to another award or the record may have changed.");
    }
  };

  return <main className="hd-shell award-page award-detail">
    <header className="hd-page-head award-page-head">
      <button type="button" className="hd-breadcrumb" onClick={() => navigate("/content?view=workspace")}>← Back to award workspace</button>
      <p className="hd-eyebrow">Simulated Curacity award · demo only</p>
      <h1>{opportunities[0]?.topic ?? "Hotel topic assignment"}</h1>
      <p>{opportunities.map((item) => `${item.hotel} · ${item.city}`).join(" / ") || "Selected hotel topic details are unavailable."}</p>
    </header>
    {error && <Notice kind="error">{error}</Notice>}
    <section className="award-detail-shell">
      <div className="award-detail-main">
        <div className="award-detail-statusline">
          <span className={`award-status award-status-${article.status}`}>{statusLabel(article.status)}</span>
          <span>{deadlineLabel(article)} · one article / one deliverable</span>
        </div>
        <h2>Editorial brief</h2>
        {opportunities.length ? <div className="award-opportunities">
          {opportunities.map((opportunity) => <article className="award-opportunity" key={opportunity.id}>
            <div className="award-opportunity-title"><div><p className="hd-eyebrow">{opportunity.topic}</p><h3>{opportunity.hotel}</h3><p>{opportunity.city}, {opportunity.region}</p></div>
              <button className="award-hotel-link" type="button" onClick={() => navigate(opportunityPath(opportunity.id, article.brandId))}>View hotel topic <span aria-hidden="true">↗</span></button>
            </div>
            <p className="award-fact-label">Factual standout</p>
            <blockquote>{opportunity.standout}</blockquote>
            <p className="award-source"><a href={opportunity.source.url} target="_blank" rel="noopener noreferrer">{opportunity.source.title} ↗</a><span>Official source · checked {dateLabel(opportunity.source.checkedOn)}. Confirm current offerings before publication; this is not a factual check of your article.</span></p>
          </article>)}
        </div> : <Notice kind="blocked">The topic details for this award are unavailable. Use the workspace to return to your records.</Notice>}
        <section className="award-timeline" aria-labelledby="award-dates-heading">
          <div><p className="hd-eyebrow">Your timeline</p><h2 id="award-dates-heading">Award dates</h2></div>
          <Dates article={article} />
          <p>Target publication window: 14–21 calendar days after the award date. The award date is the anchor; revisiting never resets it. Late or early publication can still be recorded.</p>
        </section>
        {article.status === "published" ? <section className="award-published-panel">
          <p className="hd-eyebrow">Publication recorded</p><h2>Article URL submitted</h2>
          <p>This is a record of a live URL submitted for this simulated award. Curacity has not published the article.</p>
          {article.publication && <><a className="award-live-link" href={article.publication.url} target="_blank" rel="noopener noreferrer">Open live article ↗</a><p className="award-recorded-date">Recorded {dateLabel(article.publication.recordedOn)}</p></>}
        </section> : <section className="award-submit-panel">
          {!article.opened ? <div className="award-open-callout">
            <p className="hd-eyebrow">First, open the award</p><h2>Ready to begin?</h2>
            <p>This explicit action marks the simulated award in progress. Nothing is saved just by viewing this page.</p>
            <button type="button" className="hd-primary-button award-primary" onClick={begin}>Open award and mark in progress</button>
          </div> : <>
            <p className="hd-eyebrow">When your article is live</p><h2>Record its URL</h2>
            <p>Submit a complete public article link over HTTP or HTTPS. This records publication; it does not publish the story.</p>
            <form className="award-url-form" onSubmit={submit} noValidate>
              <label htmlFor="award-publication-url">Published article URL</label>
              <div className="award-url-control"><input id="award-publication-url" type="url" inputMode="url" autoComplete="url" placeholder="https://publisher.com/story" value={url} onChange={(event) => { setUrl(event.target.value); setFormError(""); }} aria-invalid={!!formError} aria-describedby={formError ? "award-url-error" : undefined} />
                <button type="submit" className="hd-primary-button award-primary" disabled={!url.trim()}>Record URL</button>
              </div>
              {formError && <p className="award-form-error" id="award-url-error" role="alert">{formError}</p>}
            </form>
          </>}
        </section>}
        {feedback && <Notice kind={feedback.startsWith("Award opened") || feedback.startsWith("Publication URL") ? "note" : "error"}>{feedback}</Notice>}
      </div>
      <aside className="award-detail-aside">
        <p className="hd-eyebrow">At a glance</p><h2>One award. One article.</h2>
        <p>This is a single editorial assignment. If it includes multiple hotels, they remain part of one article and one payable deliverable.</p>
        <div className="award-aside-rule" />
        <strong>Demo boundary</strong><p>No real assignment or payment is made. Notifications exist only in this browser; no email is sent. Independent-award grouping and optional factual checking are deferred. No draft is required or transmitted.</p>
      </aside>
    </section>
  </main>;
}
