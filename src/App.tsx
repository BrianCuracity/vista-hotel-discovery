import { useEffect, useMemo, useRef, useState } from "react";
import { hotels, publishers, Publisher } from "./data";
import { buildDeck, Pairing } from "./matching";
import { DiscoveryScope, matchesScope, Region, scopeName } from "./discovery";
import { Geography } from "./Geography";
import { Topics } from "./Topics";
import curacityLogo from "./assets/curacity-vista-logo.png";

type View = "home" | "geography" | "topics" | "deck" | "shortlist" | "dive";
type Action = "swipe_right" | "swipe_left" | "shortlist_remove" | "deep_dive" | "format_signal";
type Log = {
  publisherId: string;
  hotelId: string;
  topic: string;
  action: Action;
  formatInterest?: string;
  timestamp: string;
};

const label = (value: string) => value[0].toUpperCase() + value.slice(1);
const imageAlt = (pairing: Pairing) => pairing.image?.illustrative
  ? `Illustrative ${pairing.topic.name} image, not a photo of ${pairing.hotel.name}`
  : `${label(pairing.topic.name)} at ${pairing.hotel.name}`;
const scrollTop = () => window.scrollTo(0, 0);
const previewKey = "curacity-preview-publisher";
const initialPublisher = () => publishers.find((item) => item.id === window.sessionStorage.getItem(previewKey)) ?? publishers[0];

function App() {
  const [publisher, setPublisher] = useState<Publisher>(initialPublisher);
  const [view, setView] = useState<View>("home");
  const [adminRoute, setAdminRoute] = useState(window.location.pathname === "/admin" || window.location.pathname === "/reference/admin");
  const [returnView, setReturnView] = useState<Exclude<View, "home">>("deck");
  const [scope, setScope] = useState<DiscoveryScope>({ kind: "all" });
  const [selectedRegion, setSelectedRegion] = useState<Region | "All regions">("All regions");
  const [shortlist, setShortlist] = useState<Pairing[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [dive, setDive] = useState<Pairing | null>(null);
  const [toast, setToast] = useState("");
  const allDeck = useMemo(() => buildDeck(hotels), []);
  const reviewed = useMemo(() => new Set(logs.filter((log) => log.action === "swipe_right" || log.action === "swipe_left").map((log) => `${log.hotelId}-${log.topic}`)), [logs]);
  const scopedDeck = allDeck.filter((pairing) => matchesScope(pairing, scope));
  const remaining = scopedDeck.filter((pairing) => !reviewed.has(pairing.id));
  const reviewedCount = scopedDeck.length - remaining.length;

  useEffect(() => {
    const onPopState = () => setAdminRoute(window.location.pathname === "/admin" || window.location.pathname === "/reference/admin");
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const leaveAdmin = () => {
    window.history.pushState({}, "", "/reference");
    setAdminRoute(false);
    scrollTop();
  };

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2200);
  };

  const record = (pairing: Pairing, action: Action, formatInterest?: string) => {
    setLogs((current) => [...current, {
      publisherId: publisher.id,
      hotelId: pairing.hotel.id,
      topic: pairing.topic.name,
      action,
      formatInterest,
      timestamp: new Date().toISOString(),
    }]);
  };

  const choosePublisher = (selected: Publisher) => {
    if (publisher.id === selected.id) {
      setView("home");
      leaveAdmin();
      return;
    }
    if (!window.confirm(`Preview as ${selected.name}? Your current progress and shortlist for ${publisher.name} will be cleared.`)) return;
    setPublisher(selected);
    window.sessionStorage.setItem(previewKey, selected.id);
    setScope({ kind: "all" });
    setSelectedRegion("All regions");
    setShortlist([]);
    setLogs([]);
    setDive(null);
    setReturnView("deck");
    setView("home");
    leaveAdmin();
  };

  const openScope = (nextScope: DiscoveryScope) => {
    const available = allDeck.some((pairing) => matchesScope(pairing, nextScope) && !reviewed.has(pairing.id));
    if (!available) {
      notify("You’ve reviewed all topics on this path. Choose another path or view your shortlist.");
      return;
    }
    setScope(nextScope);
    setView("deck");
    scrollTop();
  };

  const decide = (keep: boolean) => {
    const pairing = remaining[0];
    if (!pairing) return;
    record(pairing, keep ? "swipe_right" : "swipe_left");
    if (keep) setShortlist((current) => current.some((item) => item.id === pairing.id) ? current : [...current, pairing]);
    notify(keep ? "Added to your shortlist — no commitment." : "Dismissed from this session.");
    if (remaining.length === 1) setView("shortlist");
    scrollTop();
  };

  const goHome = () => {
    if (view !== "home") setReturnView(view);
    setView("home");
    scrollTop();
  };

  const restart = () => {
    if (!window.confirm("Start over? Your current progress, shortlist, and format choices will be cleared.")) return;
    setView("home");
    setReturnView("deck");
    setScope({ kind: "all" });
    setSelectedRegion("All regions");
    setShortlist([]);
    setLogs([]);
    setDive(null);
    scrollTop();
  };

  if (adminRoute) {
    return (
      <AdminPreview publisher={publisher} onSelect={choosePublisher} onBack={leaveAdmin} />
    );
  }

  return (
    <div className="app">
      <Top onHome={view === "home" ? undefined : goHome} onShortlist={view === "shortlist" ? undefined : () => { setView("shortlist"); scrollTop(); }} shortlistCount={shortlist.length} publisher={publisher} />
      {view === "home" && (
        <CreatorHome
          publisher={publisher}
          deck={allDeck}
          next={remaining[0]}
          reviewedCount={reviewedCount}
          scopeTotal={scopedDeck.length}
          scopeLabel={scopeName(scope, hotels)}
          shortlist={shortlist}
          onReview={() => { if (remaining.length) { setView("deck"); scrollTop(); } }}
          onGeneral={() => openScope({ kind: "all" })}
          onGeography={() => { setView("geography"); scrollTop(); }}
          onTopics={() => { setView("topics"); scrollTop(); }}
          onShortlist={() => { setView("shortlist"); scrollTop(); }}
          onResume={() => { setView(returnView); scrollTop(); }}
          onRestart={restart}
          returnView={returnView}
        />
      )}
      {view === "geography" && (
        <Geography
          hotels={hotels}
          pairings={allDeck}
          reviewed={reviewed}
          selected={selectedRegion}
          onSelect={setSelectedRegion}
          onStart={openScope}
          onAll={() => openScope({ kind: "all" })}
          onTopics={() => { setView("topics"); scrollTop(); }}
        />
      )}
      {view === "topics" && (
        <Topics
          pairings={allDeck}
          reviewed={reviewed}
          onStart={(topic) => openScope({ kind: "topic", value: topic })}
          onAll={() => openScope({ kind: "all" })}
          onGeography={() => { setView("geography"); scrollTop(); }}
        />
      )}
      {view === "deck" && (
        <Deck
          deck={remaining}
          compact={scope.kind === "all"}
          reviewedCount={reviewedCount}
          totalCount={scopedDeck.length}
          scopeLabel={scopeName(scope, hotels)}
          publisher={publisher}
          decide={decide}
          review={() => { setView("shortlist"); scrollTop(); }}
          changePath={goHome}
          shortlistCount={shortlist.length}
        />
      )}
      {view === "shortlist" && (
        <Shortlist
          items={shortlist}
          logs={logs}
          all={allDeck}
          publisher={publisher}
          onOpen={(pairing) => {
            record(pairing, "deep_dive");
            setDive(pairing);
            setView("dive");
            scrollTop();
          }}
          onRemove={(pairing) => {
            setShortlist((current) => current.filter((item) => item.id !== pairing.id));
            record(pairing, "shortlist_remove");
            notify("Removed from shortlist.");
          }}
          onResume={() => { if (remaining.length) { setView("deck"); scrollTop(); } }}
          onRestart={restart}
          canResume={remaining.length > 0}
        />
      )}
      {view === "dive" && dive && (
        <DeepDive
          pairing={dive}
          publisher={publisher}
          onBack={() => { setView("shortlist"); scrollTop(); }}
          onSignal={(format) => {
            record(dive, "format_signal", format);
            notify(`Noted: ${format}`);
          }}
        />
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

function Top({ onHome, onShortlist, shortlistCount, publisher }: { onHome?: () => void; onShortlist?: () => void; shortlistCount: number; publisher: Publisher }) {
  return (
    <header className="topbar">
      <img className="wordmark" src={curacityLogo} alt="Curacity VISTA" />
      <div className="topbar-actions">
        <span className="workspace-context"><span>Creator preview</span><strong>{publisher.name}</strong></span>
        {onShortlist && <button className="top-link" onClick={onShortlist}>Shortlist ({shortlistCount})</button>}
        {onHome && <button className="top-link" onClick={onHome}>Home</button>}
      </div>
    </header>
  );
}

function CreatorHome({ publisher, deck, next, reviewedCount, scopeTotal, scopeLabel, shortlist, onReview, onGeneral, onGeography, onTopics, onShortlist, onResume, onRestart, returnView }: {
  publisher: Publisher;
  deck: Pairing[];
  next?: Pairing;
  reviewedCount: number;
  scopeTotal: number;
  scopeLabel: string;
  shortlist: Pairing[];
  onReview: () => void;
  onGeneral: () => void;
  onGeography: () => void;
  onTopics: () => void;
  onShortlist: () => void;
  onResume: () => void;
  onRestart: () => void;
  returnView: Exclude<View, "home">;
}) {
  return (
    <main className="shell creator-home">
      <section className="home-hero">
        <div className="home-intro">
          <div className="eyebrow">{publisher.name} / creator workspace</div>
          <h1>Your next story<br /><em>starts here.</em></h1>
          <p className="lede">Explore hotel story ideas. Start with a place, a topic, or the full deck.</p>
          <div className="entry-doors" aria-label="Choose how to explore opportunities">
            <button className="entry-door featured" onClick={onGeneral}><span>01 / THE FULL DECK</span><strong>Swipe through everything</strong><small>Review one opportunity at a time.</small><b aria-hidden="true">↗</b></button>
            <button className="entry-door" onClick={onGeography}><span>02 / BY PLACE</span><strong>Explore the map</strong><small>Find hotels in a region you want to cover.</small><b aria-hidden="true">↗</b></button>
            <button className="entry-door" onClick={onTopics}><span>03 / BY TOPIC</span><strong>Choose your topic</strong><small>Explore a topic that interests you.</small><b aria-hidden="true">↗</b></button>
          </div>
          {returnView !== "deck" && <div className="home-actions"><button className="text-button" onClick={onResume}>Resume {returnView === "dive" ? "story details" : returnView === "geography" ? "the map" : returnView === "topics" ? "topics" : "shortlist"} ↗</button></div>}
          <p className="demo-note">Prototype workspace · Publication and property names are real. Topics are research prompts, not claims or endorsements by the organizations shown. No sign-in is connected.</p>
        </div>
        <div className="home-feature">
          {next?.image && <img className="home-feature-image" src={next.image.src} alt={imageAlt(next)} />}
          <div className="feature-kicker">{scopeLabel.toUpperCase()} <span>{next ? `${reviewedCount + 1} / ${scopeTotal}` : "ALL REVIEWED"}</span></div>
          {next ? (
            <>
              <div className="feature-main">
                <span className="feature-location">{next.hotel.location}</span>
                <h2>{next.hotel.name}</h2>
                <span className="feature-topic">Topic · {next.topic.name}</span>
              </div>
              <div className="feature-bottom">
                <p>{next.image?.credit ?? "Topic photo unavailable"} · Explore the stay and decide if there’s a story here.</p>
                <button className="feature-button" onClick={onReview}>Review this opportunity ↗</button>
              </div>
            </>
          ) : (
            <div className="feature-main"><h2>You’ve reviewed this set.</h2><p>Keep investigating the stories you saved, or explore another path.</p><button className="feature-button" onClick={onShortlist}>View your shortlist ↗</button><button className="text-button feature-reset" onClick={onRestart}>Start over</button></div>
          )}
        </div>
      </section>

      <section className="home-body" aria-label="Your workspace overview">
        <div className="home-main">
          <div className="home-section-head"><div><div className="eyebrow">Story finder</div><h2>Ideas for your desk.</h2></div><button className="text-button" onClick={onReview} disabled={!next}>Review opportunities ↗</button></div>
          <p className="home-subtitle">Explore properties and topics worth a closer look.</p>
          <div className="idea-grid">
            {deck.slice(0, 3).map((pairing) => (
              <article className="idea-card" key={pairing.id}>
                <div className="idea-photo">{pairing.image ? <img src={pairing.image.src} alt={imageAlt(pairing)} loading="lazy" /> : <div className="topic-image-placeholder" />}<span>{pairing.image?.credit ?? "Topic photo unavailable"}</span></div>
                <div className="idea-content">
                  <span className="idea-topic">{pairing.topic.name}</span>
                  <h3>{pairing.hotel.name}</h3>
                  <p className="idea-location">{pairing.hotel.location}</p>
                  <p className="idea-copy">{pairing.hotel.description}</p>
                  <a href={pairing.hotel.sourceUrl} target="_blank" rel="noopener noreferrer">Official property page ↗</a>
                </div>
              </article>
            ))}
          </div>
        </div>
        <aside className="home-rail">
          <div className="home-rail-card">
            <div className="eyebrow">Your shortlist</div>
            <strong>{shortlist.length} saved {shortlist.length === 1 ? "idea" : "ideas"}</strong>
            {shortlist.length ? <ul>{shortlist.slice(0, 2).map((item) => <li key={item.id}>{item.hotel.name} <span>· {item.topic.name}</span></li>)}</ul> : <p>Keep promising topics here while you review.</p>}
            <button className="text-button" onClick={onShortlist}>Open shortlist ↗</button>
          </div>
        </aside>
      </section>
    </main>
  );
}

function AdminPreview({ publisher, onSelect, onBack }: { publisher: Publisher; onSelect: (publisher: Publisher) => void; onBack: () => void }) {
  return (
    <main className="admin-page">
      <div className="admin-wrap">
        <div className="admin-top"><strong>Admin preview utility</strong><button onClick={onBack}>Back to workspace</button></div>
        <h1>Publication preview</h1>
        <p>Choose which creator workspace to preview. This is an unprotected demo control, not an admin login or access-control system. Switching publications clears the current review session.</p>
        <div className="admin-list" aria-label="Publication previews">
          {publishers.map((item) => (
            <div className="admin-row" key={item.id}>
              <div><strong>{item.name}</strong>{item.id === publisher.id && <span>Current preview</span>}</div>
              <button onClick={() => onSelect(item)}>{item.id === publisher.id ? "Open workspace" : "Preview workspace"}</button>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

function Deck({
  deck, compact, reviewedCount, totalCount, scopeLabel, publisher, decide, review, changePath, shortlistCount,
}: {
  deck: Pairing[];
  compact: boolean;
  reviewedCount: number;
  totalCount: number;
  scopeLabel: string;
  publisher: Publisher;
  decide: (keep: boolean) => void;
  review: () => void;
  changePath: () => void;
  shortlistCount: number;
}) {
  const pairing = deck[0];
  const pointerStart = useRef(0);
  const [drag, setDrag] = useState(0);
  if (!pairing) return null;
  const clampedDrag = Math.max(-180, Math.min(180, drag));
  const rotation = clampedDrag / 18;

  return (
    <main className={`shell deck-shell${compact ? " compact-deck" : ""}`}>
      {!compact && <>
        <div className="deck-head">
          <div>
            <div className="eyebrow">{scopeLabel} · {publisher.name}</div>
            <p className="demo-note">Topics are starting points for research, not publication or hotel claims.</p>
            <div className="meta">Opportunity {reviewedCount + 1} of {totalCount}</div>
          </div>
          <div className="deck-tools">
            <div className="progress"><i style={{ width: `${((reviewedCount + 1) / totalCount) * 100}%` }} /></div>
            <button className="button alt review-button" onClick={review}>
              Review shortlist ({shortlistCount})
            </button>
          </div>
        </div>
        <button className="text-button change-path" onClick={changePath}>← Choose another starting point</button>
      </>}
      <div className={`deck ${drag < 0 ? "swiping-left" : drag > 0 ? "swiping-right" : ""}`}>
        <div className="swipe-note left">Dismiss</div>
        <div className="swipe-note right">Shortlist</div>
        <article
          className="card deck-card-motion"
          style={{ transform: `translateX(${clampedDrag}px) rotate(${rotation}deg)` }}
          onPointerDown={(event) => {
            if ((event.target as HTMLElement).closest("button, summary, details")) return;
            pointerStart.current = event.clientX;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) setDrag(event.clientX - pointerStart.current);
          }}
          onPointerUp={(event) => {
            if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
            if (Math.abs(drag) > 70) decide(drag > 0);
            setDrag(0);
            event.currentTarget.releasePointerCapture(event.pointerId);
          }}
          onPointerCancel={() => setDrag(0)}
        >
          <CardImage pairing={pairing} />
          {compact && <span className="deck-card-count" aria-label={`Opportunity ${reviewedCount + 1} of ${totalCount}`}>{reviewedCount + 1} / {totalCount}</span>}
          <div className="card-body">
            <div className="feature">Topic</div>
            <h3 className="topic-title">{label(pairing.topic.name)}</h3>
            <div className="explanation">{pairing.explanation}</div>
            {pairing.hotel.topics.length > 1 && <div className="supporting-label">Other topics at this hotel</div>}
            {pairing.hotel.topics.length > 1 && <div className="chips">
              {pairing.hotel.topics.filter((topic) => topic !== pairing.topic.name).map((topic) => (
                <span className="chip" key={topic}>{topic}</span>
              ))}
            </div>}
            <PairingDetails pairing={pairing} />
          </div>
        </article>
        <div className="card-actions">
          <button className="circle" aria-label="Dismiss opportunity" onClick={() => decide(false)}>Dismiss</button>
          <button className="circle right" aria-label="Add opportunity to shortlist" onClick={() => decide(true)}>Shortlist</button>
        </div>
        <p className="meta" style={{ textAlign: "center" }}>Shortlist means “keep this on my radar” — nothing more.</p>
      </div>
    </main>
  );
}

function CardImage({ pairing }: { pairing: Pairing }) {
  return (
    <div className="photo">
      {pairing.image ? <img className="hotel-photo" src={pairing.image.src} alt={imageAlt(pairing)} /> : <div className="topic-image-placeholder" />}
      <div className="photo-topic"><span>Topic</span><strong>{pairing.topic.name}</strong></div>
      <div className="photo-copy">
        <div className="meta">{pairing.hotel.location}</div>
        <h2>{pairing.hotel.name}</h2>
        <p>{pairing.image?.credit ?? "Topic photo unavailable"}</p>
      </div>
    </div>
  );
}

function PairingDetails({ pairing }: { pairing: Pairing }) {
  return (
    <details className="details">
      <summary>Open the reporting desk</summary>
      <div className="detail-grid">
        <div>
          <h4>About the stay</h4>
          <p>{pairing.hotel.description}</p>
          <h4>Topic context</h4>
          <p>{pairing.hotel.topicDetails[pairing.topic.name]}</p>
          <a className="source-link" href={pairing.hotel.sourceUrl} target="_blank" rel="noopener noreferrer">View official property page ↗</a>
        </div>
        <div>
          <h4>Other topics</h4>
          {pairing.hotel.topics.filter((topic) => topic !== pairing.topic.name).map((topic) => <p key={topic}>{topic}</p>)}
          <p className="demo-note">Check facts, assets, and current events with the property before reporting.</p>
        </div>
      </div>
    </details>
  );
}

function Shortlist({
  items, logs, all, publisher, onOpen, onRemove, onResume, onRestart, canResume,
}: {
  items: Pairing[];
  logs: Log[];
  all: Pairing[];
  publisher: Publisher;
  onOpen: (pairing: Pairing) => void;
  onRemove: (pairing: Pairing) => void;
  onResume: () => void;
  onRestart: () => void;
  canResume: boolean;
}) {
  const counts = items.reduce<Record<string, number>>((result, item) => {
    result[item.topic.name] = (result[item.topic.name] || 0) + 1;
    return result;
  }, {});
  const latestSignals = new Map<string, string>();
  logs.filter((log) => log.action === "format_signal").forEach((log) => {
    latestSignals.set(`${log.hotelId}-${log.topic}`, log.formatInterest || "Not sure yet");
  });

  return (
    <main className="shell">
      <div className="select-head">
        <div>
          <div className="eyebrow">Your editorial radar</div>
          <h2>Shortlist</h2>
          <p>Exploring for <strong>{publisher.name}</strong></p>
          <p className="demo-note">Topics are starting points for research, not publisher or property endorsements.</p>
          <p>{items.length ? `${items.length} opportunities worth keeping close.` : "Nothing saved yet. That is useful information too."}</p>
        </div>
        <div className="small-actions">
          {canResume && <button className="button alt" onClick={onResume}>Review deck</button>}
          <button className="button" onClick={onRestart}>Start over</button>
        </div>
      </div>
      <div className="shortlist-grid">
        <div className="list">
          {items.length ? items.map((item) => (
            <article className="list-item" key={item.id}>
              {item.image ? <img className="list-photo" src={item.image.src} alt={imageAlt(item)} loading="lazy" /> : <div className="list-photo topic-image-placeholder"><span>Topic photo unavailable</span></div>}
              <div><span className="feature">Topic · {item.topic.name}</span><h3>{item.hotel.name}</h3><p>{item.explanation}</p></div>
              <div className="small-actions"><button className="button alt" onClick={() => onRemove(item)}>Remove</button><button className="button" onClick={() => onOpen(item)}>Deep dive</button></div>
            </article>
          )) : <div className="empty"><div className="eyebrow" style={{ justifyContent: "center" }}>A clear desk</div><h2>Leave room for the right story.</h2><p>Review the opportunities and save topics you want to investigate.</p></div>}
        </div>
        <SessionSummary items={items} logs={logs} all={all} counts={counts} latestSignals={latestSignals} />
      </div>
    </main>
  );
}

function SessionSummary({ items, logs, all, counts, latestSignals }: { items: Pairing[]; logs: Log[]; all: Pairing[]; counts: Record<string, number>; latestSignals: Map<string, string> }) {
  const seen = logs.filter((log) => log.action === "swipe_left" || log.action === "swipe_right").length;
  const dismissed = logs.filter((log) => log.action === "swipe_left").length;
  return (
    <aside className="side-panel">
      <div className="label">Session summary</div>
      <h3>{items.length} shortlisted from {seen} seen</h3>
      <div className="summary-list">
        <div className="stat"><span>Shortlisted</span><b>{items.length}</b></div>
        {Object.entries(counts).map(([topic, count]) => <div className="stat" key={topic}><span>{topic}</span><b>{count}</b></div>)}
        <div className="stat"><span>Dismissed</span><b>{dismissed}</b></div>
        <p>Latest format choices</p>
        {[...latestSignals.entries()].map(([key, format]) => {
          const pairing = all.find((item) => `${item.hotel.id}-${item.topic.name}` === key);
          return <div key={key}>{pairing ? `${pairing.hotel.name} · ${pairing.topic.name}` : key} — {format}</div>;
        })}
      </div>
    </aside>
  );
}

function DeepDive({ pairing, publisher, onBack, onSignal }: { pairing: Pairing; publisher: Publisher; onBack: () => void; onSignal: (format: string) => void }) {
  return (
    <main className="shell dive">
      <button className="button alt" onClick={onBack}>← Back to shortlist</button>
      <p className="publisher-context">Exploring for <strong>{publisher.name}</strong></p>
      <section className="dive-hero section"><CardImage pairing={pairing} /><div className="dive-copy"><div className="feature">Topic · {pairing.topic.name}</div><h1>{pairing.hotel.name}</h1><p className="lede">{pairing.hotel.location}. {pairing.hotel.description}</p><p className="explanation">{pairing.explanation}</p></div></section>
      <section className="section"><div className="eyebrow">Topic</div><h2 className="section-title">{pairing.topic.name}</h2><p className="lede">{pairing.hotel.topicDetails[pairing.topic.name]}</p><a className="source-link" href={pairing.hotel.sourceUrl} target="_blank" rel="noopener noreferrer">Explore official property details ↗</a><h3 className="other-topics-heading">Other topics</h3><div className="chips">{pairing.hotel.topics.filter((topic) => topic !== pairing.topic.name).map((topic) => <span className="chip" key={topic}>{topic}</span>)}</div></section>
      <section className="section"><div className="eyebrow">How might you tell it?</div><h2 className="section-title">Choose a format</h2><p>These are suggested formats for the prototype, not an official publication plan or a commitment.</p><div className="format-buttons">{[...publisher.suggestedFormats, "Not sure yet"].map((format) => <button className="button alt" key={format} onClick={() => onSignal(format)}>{format}</button>)}</div></section>
    </main>
  );
}

export default App;