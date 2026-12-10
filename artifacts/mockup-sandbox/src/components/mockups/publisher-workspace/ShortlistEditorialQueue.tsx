import { useState } from "react";

type Topic = {
  id: string;
  hotel: string;
  topic: string;
  image: string;
  month: string;
  dateRange: string;
  city: string;
  note: string;
};

const initialTopics: Topic[] = [
  {
    id: "walker",
    hotel: "Walker Hotel Greenwich Village",
    topic: "Fine Dining",
    image: "/__mockup/images/publisher-workspace/walker-1.webp",
    month: "December 2026",
    dateRange: "Dec 08 – Dec 22, 2026",
    city: "New York, NY",
    note: "A neighborhood dining story with a distinctly downtown point of view.",
  },
  {
    id: "aman",
    hotel: "Aman New York",
    topic: "Architecture & Design",
    image: "/__mockup/images/publisher-workspace/aman-1.webp",
    month: "January 2027",
    dateRange: "Jan 12 – Jan 28, 2027",
    city: "New York, NY",
    note: "A closer look at the landmark Crown Building’s considered transformation.",
  },
  {
    id: "lotte",
    hotel: "Lotte New York Palace",
    topic: "Wellness & Spa",
    image: "/__mockup/images/publisher-workspace/lotte-1.webp",
    month: "January 2027",
    dateRange: "Jan 20 – Feb 04, 2027",
    city: "New York, NY",
    note: "A restorative city stay, from the spa ritual to the quiet of the courtyard.",
  },
  {
    id: "mercer",
    hotel: "The Mercer House",
    topic: "Fine Dining",
    image: "/__mockup/images/publisher-workspace/dining.jpg",
    month: "February 2027",
    dateRange: "Feb 06 – Feb 20, 2027",
    city: "Savannah, GA",
    note: "Southern ingredients and intimate hospitality at the center of the story.",
  },
  {
    id: "ventana",
    hotel: "Ventana Big Sur",
    topic: "Adventure",
    image: "/__mockup/images/publisher-workspace/adventure-forest.jpg",
    month: "February 2027",
    dateRange: "Feb 18 – Mar 04, 2027",
    city: "Big Sur, CA",
    note: "An outdoors-first escape shaped by redwood trails and the Pacific coast.",
  },
];

const months = ["All months", "December 2026", "January 2027", "February 2027"];

function CalendarIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <rect x="2.5" y="4" width="15" height="13" rx="2" />
      <path d="M6 2.5v3M14 2.5v3M2.5 8h15" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="7.2" />
      <path d="M10 5.8v4.5l3 1.8" />
    </svg>
  );
}

export function ShortlistEditorialQueue() {
  const [topics, setTopics] = useState(initialTopics);
  const [activeMonth, setActiveMonth] = useState("All months");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftRange, setDraftRange] = useState("");
  const [removedTopic, setRemovedTopic] = useState<Topic | null>(null);

  const filteredTopics =
    activeMonth === "All months"
      ? topics
      : topics.filter((topic) => topic.month === activeMonth);
  const groupedTopics = months.slice(1).map((month) => ({
    month,
    entries: filteredTopics.filter((topic) => topic.month === month),
  }));

  const startEdit = (topic: Topic) => {
    setEditingId(topic.id);
    setDraftRange(topic.dateRange);
  };

  const saveTiming = (id: string) => {
    setTopics((current) =>
      current.map((topic) =>
        topic.id === id ? { ...topic, dateRange: draftRange } : topic,
      ),
    );
    setEditingId(null);
  };

  const removeTopic = (topic: Topic) => {
    setTopics((current) => current.filter((item) => item.id !== topic.id));
    setRemovedTopic(topic);
    setEditingId(null);
    window.setTimeout(() => setRemovedTopic(null), 5500);
  };

  const undoRemove = () => {
    if (!removedTopic) return;
    setTopics((current) => [...current, removedTopic]);
    setRemovedTopic(null);
  };

  return (
    <main className="sq-page">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap');
        .sq-page {
          --sq-ink: #191b3a;
          --sq-muted: #696b80;
          --sq-line: #e8e7ef;
          --sq-indigo: #4658db;
          --sq-canvas: #f6f5fa;
          min-height: 100dvh;
          background: var(--sq-canvas);
          color: var(--sq-ink);
          font-family: Inter, sans-serif;
          font-size: 16px;
        }
        .sq-page * { box-sizing: border-box; }
        .sq-page button, .sq-page input { font: inherit; }
        .sq-topbar {
          height: 76px; padding: 0 54px; display: flex; align-items: center;
          justify-content: space-between; background: #fff; border-bottom: 1px solid #ecebf2;
        }
        .sq-brand { display: flex; align-items: center; gap: 26px; min-width: 300px; }
        .sq-logo { width: 158px; height: auto; display: block; }
        .sq-brand-divider { height: 29px; width: 1px; background: #e8e7ef; }
        .sq-publisher { display: flex; flex-direction: column; gap: 3px; }
        .sq-publisher small { color: #85869a; font-size: 12px; letter-spacing: .055em; text-transform: uppercase; }
        .sq-publisher strong { font-family: Poppins, sans-serif; font-size: 14px; font-weight: 600; }
        .sq-nav { height: 100%; display: flex; align-items: stretch; gap: 34px; }
        .sq-nav button {
          background: transparent; border: 0; color: #6d6f83; cursor: pointer;
          position: relative; font-size: 14px; padding: 0 1px;
        }
        .sq-nav button.active { color: var(--sq-ink); font-weight: 600; }
        .sq-nav button.active:after {
          content: ""; position: absolute; height: 3px; bottom: 0; left: 0; right: 0;
          background: var(--sq-indigo); border-radius: 3px 3px 0 0;
        }
        .sq-user {
          display: flex; align-items: center; gap: 10px; border: 0; background: none;
          color: var(--sq-ink); font-size: 14px; font-weight: 500; min-width: 150px; justify-content: flex-end;
        }
        .sq-avatar {
          width: 34px; height: 34px; border-radius: 50%; background: #e8e9fa; color: #414bb3;
          display: grid; place-items: center; font-size: 12px; font-weight: 700;
        }
        .sq-main { max-width: 1172px; margin: 0 auto; padding: 39px 0 74px; }
        .sq-breadcrumb { color: #7a7b8e; font-size: 14px; margin-bottom: 20px; }
        .sq-breadcrumb span { margin: 0 9px; color: #b3b3c1; }
        .sq-heading-row { display: flex; align-items: flex-end; justify-content: space-between; }
        .sq-eyebrow { color: #5b62b4; font-size: 13px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; margin: 0 0 9px; }
        .sq-title { font: 600 32px/1.25 Poppins, sans-serif; letter-spacing: -.035em; margin: 0; }
        .sq-subtitle { margin: 9px 0 0; color: #686a7f; font-size: 15px; line-height: 1.55; }
        .sq-updated { color: #8a8b9d; font-size: 13px; margin: 0 2px 7px; }
        .sq-summary {
          margin-top: 27px; display: flex; align-items: center; gap: 0; min-height: 86px;
          padding: 17px 24px; background: #fff; border: 1px solid #e9e8f0; border-radius: 12px;
          box-shadow: 0 3px 12px rgba(30, 31, 66, .025);
        }
        .sq-summary-lead { min-width: 237px; display: flex; align-items: center; gap: 13px; }
        .sq-summary-mark {
          width: 43px; height: 43px; display: grid; place-items: center; border-radius: 11px;
          background: #e7f4fa; color: #146082;
        }
        .sq-summary-mark svg { width: 21px; height: 21px; fill: none; stroke: currentColor; stroke-width: 1.6; }
        .sq-summary-lead strong { display: block; font: 600 17px Poppins, sans-serif; }
        .sq-summary-lead span { display: block; margin-top: 3px; font-size: 13px; color: #74758a; }
        .sq-metric { border-left: 1px solid #edecf2; padding: 1px 30px; }
        .sq-metric strong { font: 600 22px/1 Space Grotesk, sans-serif; display: block; }
        .sq-metric span { display: block; margin-top: 6px; font-size: 13px; color: #74758a; }
        .sq-note {
          margin-top: 17px; border: 1px solid #d8e8f0; background: #eef7fb; color: #25556c;
          padding: 13px 16px; border-radius: 8px; display: flex; align-items: center; gap: 11px;
          font-size: 14px; line-height: 1.5;
        }
        .sq-note-symbol { width: 20px; height: 20px; flex: 0 0 20px; display: grid; place-items: center; border: 1.5px solid #4b849c; border-radius: 50%; font-size: 12px; font-weight: 700; }
        .sq-note strong { font-weight: 700; }
        .sq-toolbar { margin-top: 32px; display: flex; align-items: center; justify-content: space-between; }
        .sq-toolbar h2 { margin: 0; font: 600 19px Poppins, sans-serif; letter-spacing: -.02em; }
        .sq-filter-label { color: #818295; font-size: 13px; margin-right: 10px; }
        .sq-filters { display: flex; align-items: center; gap: 7px; }
        .sq-filter {
          height: 35px; border: 1px solid #dfdee9; border-radius: 18px; background: transparent;
          padding: 0 13px; color: #65677c; font-size: 13px; cursor: pointer; transition: background .15s, color .15s, border .15s;
        }
        .sq-filter:hover { border-color: #9ca1da; }
        .sq-filter.selected { color: #fff; background: #414bb3; border-color: #414bb3; }
        .sq-queue { margin-top: 17px; }
        .sq-month-group { margin-top: 22px; }
        .sq-month-heading {
          display: flex; align-items: center; gap: 11px; margin-bottom: 12px;
        }
        .sq-month-heading h3 { margin: 0; font: 600 16px Poppins, sans-serif; }
        .sq-month-rule { height: 1px; flex: 1; background: #e4e3ed; }
        .sq-month-count { color: #828397; font-size: 13px; }
        .sq-topic {
          background: #fff; border: 1px solid #e9e8ef; border-radius: 11px; overflow: hidden;
          margin-bottom: 11px; box-shadow: 0 2px 10px rgba(31, 32, 63, .025);
          transition: border-color .18s;
        }
        .sq-topic:hover { border-color: #d5d5e5; }
        .sq-topic-main { min-height: 142px; display: grid; grid-template-columns: 170px minmax(260px, 1fr) 220px 190px; align-items: center; }
        .sq-photo { width: 170px; height: 142px; object-fit: cover; display: block; }
        .sq-content { padding: 18px 25px; min-width: 0; }
        .sq-topic-kind { display: flex; align-items: center; gap: 7px; color: #146082; font-size: 13px; font-weight: 600; margin-bottom: 8px; }
        .sq-kind-dot { width: 7px; height: 7px; border-radius: 50%; background: #2d829f; }
        .sq-hotel { margin: 0; font: 600 18px/1.38 Poppins, sans-serif; letter-spacing: -.02em; }
        .sq-city { color: #78798c; font-size: 13px; margin-top: 5px; }
        .sq-date { padding: 6px 18px; border-left: 1px solid #efedf3; }
        .sq-date-label { display: flex; gap: 7px; align-items: center; color: #818295; font-size: 12px; margin-bottom: 8px; }
        .sq-date-label svg { width: 15px; height: 15px; stroke: #777a91; fill: none; stroke-width: 1.5; }
        .sq-date strong { font: 600 14px Space Grotesk, sans-serif; white-space: nowrap; }
        .sq-status { margin-top: 9px; color: #146082; font-size: 12px; font-weight: 600; display: flex; gap: 6px; align-items: center; }
        .sq-status:before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: #2784a0; }
        .sq-actions { padding: 0 19px 0 13px; display: flex; flex-direction: column; align-items: stretch; gap: 7px; }
        .sq-action {
          min-height: 35px; border-radius: 6px; padding: 0 11px; cursor: pointer; font-size: 13px;
          font-weight: 600; transition: background .15s, border-color .15s, color .15s;
        }
        .sq-edit { color: #414bb3; background: #fff; border: 1px solid #d9dbf2; }
        .sq-edit:hover { background: #f4f4ff; border-color: #b9bdec; }
        .sq-remove { color: #77788a; background: transparent; border: 1px solid transparent; }
        .sq-remove:hover { color: #a43f4d; background: #fff6f6; border-color: #f0d8dc; }
        .sq-edit-panel {
          background: #fafaff; border-top: 1px solid #e9e8f1; padding: 19px 24px 20px 194px;
          display: flex; align-items: end; gap: 15px; animation: sq-reveal .2s ease-out;
        }
        @keyframes sq-reveal { from { opacity: 0; transform: translateY(-5px); } to { opacity: 1; transform: translateY(0); } }
        .sq-edit-copy { margin-right: auto; }
        .sq-edit-copy strong { display: block; font: 600 14px Poppins, sans-serif; }
        .sq-edit-copy span { display: block; margin-top: 4px; color: #74758a; font-size: 13px; }
        .sq-input-wrap label { display: block; color: #686a7e; font-size: 12px; margin-bottom: 6px; }
        .sq-input-wrap input { height: 37px; width: 220px; border: 1px solid #dcdae8; border-radius: 6px; padding: 0 10px; color: var(--sq-ink); background: #fff; font-size: 13px; outline: none; }
        .sq-input-wrap input:focus { border-color: #777fdb; box-shadow: 0 0 0 3px rgba(70,88,219,.1); }
        .sq-save, .sq-cancel { height: 37px; border-radius: 6px; padding: 0 14px; cursor: pointer; font-size: 13px; font-weight: 600; }
        .sq-save { background: #414bb3; color: #fff; border: 1px solid #414bb3; }
        .sq-save:hover { background: #343e9f; }
        .sq-cancel { background: #fff; color: #65677a; border: 1px solid #dedde8; }
        .sq-cancel:hover { background: #f4f3f9; }
        .sq-empty { padding: 38px; text-align: center; color: #77788c; background: #fff; border: 1px dashed #d9d8e5; border-radius: 10px; }
        .sq-empty strong { display: block; color: var(--sq-ink); margin-bottom: 6px; font: 600 16px Poppins, sans-serif; }
        .sq-footer-note { display: flex; align-items: center; justify-content: space-between; margin-top: 28px; color: #828396; font-size: 13px; }
        .sq-footer-note strong { color: #55576d; font-weight: 600; }
        .sq-toast {
          position: fixed; z-index: 10; bottom: 26px; left: 50%; transform: translateX(-50%);
          display: flex; align-items: center; gap: 22px; padding: 14px 16px 14px 19px;
          color: #fff; background: #252744; border-radius: 9px; box-shadow: 0 8px 28px rgba(20,20,48,.2);
          font-size: 14px; animation: sq-toast-in .2s ease-out;
        }
        @keyframes sq-toast-in { from { opacity: 0; transform: translate(-50%, 8px); } to { opacity: 1; transform: translate(-50%, 0); } }
        .sq-toast button { border: 0; background: none; color: #c6cbff; font-weight: 700; cursor: pointer; padding: 2px; }
        @media (max-width: 900px) {
          .sq-topbar { padding: 0 22px; }
          .sq-main { padding: 30px 22px 55px; }
          .sq-nav { gap: 16px; }
          .sq-nav button { font-size: 12px; }
          .sq-brand { min-width: auto; gap: 14px; }
          .sq-user { min-width: auto; }
          .sq-topic-main { grid-template-columns: 145px minmax(190px, 1fr) 195px 155px; }
          .sq-photo { width: 145px; }
          .sq-actions { padding-right: 10px; }
          .sq-content { padding-left: 18px; padding-right: 14px; }
          .sq-edit-panel { padding-left: 165px; }
        }
        @media (max-width: 680px) {
          .sq-topbar { height: auto; min-height: 68px; padding: 12px 17px; flex-wrap: wrap; gap: 11px; }
          .sq-logo { width: 132px; }
          .sq-brand { gap: 11px; }
          .sq-brand-divider { height: 24px; }
          .sq-publisher small { font-size: 10px; }
          .sq-publisher strong { font-size: 12px; }
          .sq-nav { order: 3; width: 100%; overflow-x: auto; height: 43px; gap: 25px; }
          .sq-nav button { flex: 0 0 auto; font-size: 13px; }
          .sq-user { margin-left: auto; font-size: 0; }
          .sq-main { padding: 25px 16px 44px; }
          .sq-breadcrumb { font-size: 12px; margin-bottom: 16px; }
          .sq-heading-row { display: block; }
          .sq-title { font-size: 26px; }
          .sq-subtitle { font-size: 14px; }
          .sq-updated { display: none; }
          .sq-summary { min-height: auto; padding: 15px; flex-wrap: wrap; gap: 0; }
          .sq-summary-lead { width: 100%; min-width: 0; padding-bottom: 14px; }
          .sq-metric { flex: 1; padding: 10px 9px 2px; border-top: 1px solid #edecf2; border-left: 0; }
          .sq-metric + .sq-metric { border-left: 1px solid #edecf2; }
          .sq-metric strong { font-size: 19px; }
          .sq-metric span { font-size: 11px; line-height: 1.3; }
          .sq-note { align-items: flex-start; font-size: 13px; }
          .sq-toolbar { margin-top: 26px; display: block; }
          .sq-toolbar h2 { font-size: 18px; margin-bottom: 13px; }
          .sq-filters { overflow-x: auto; padding-bottom: 3px; }
          .sq-filter-label { display: none; }
          .sq-filter { flex: 0 0 auto; font-size: 12px; padding: 0 11px; }
          .sq-month-group { margin-top: 22px; }
          .sq-month-heading h3 { font-size: 15px; }
          .sq-topic-main { display: grid; grid-template-columns: 98px minmax(0, 1fr); align-items: stretch; }
          .sq-photo { grid-column: 1; grid-row: 1 / span 2; width: 98px; height: 100%; min-height: 170px; }
          .sq-content { padding: 15px 13px 7px; }
          .sq-topic-kind { font-size: 11px; margin-bottom: 6px; }
          .sq-hotel { font-size: 15px; line-height: 1.35; }
          .sq-city { font-size: 12px; margin-top: 4px; }
          .sq-date { border: 0; padding: 2px 13px 12px; }
          .sq-date-label { font-size: 11px; margin-bottom: 5px; }
          .sq-date strong { font-size: 13px; }
          .sq-status { margin-top: 6px; font-size: 11px; }
          .sq-actions { grid-column: 1 / -1; display: flex; flex-direction: row; padding: 10px 12px; border-top: 1px solid #efedf3; }
          .sq-action { flex: 1; min-height: 34px; }
          .sq-edit-panel { padding: 15px; display: grid; grid-template-columns: 1fr 1fr; gap: 11px; }
          .sq-edit-copy { grid-column: 1 / -1; }
          .sq-input-wrap { grid-column: 1 / -1; }
          .sq-input-wrap input { width: 100%; }
          .sq-save, .sq-cancel { width: 100%; }
          .sq-footer-note { display: block; line-height: 1.6; }
          .sq-footer-note span { display: block; margin-top: 5px; }
          .sq-toast { width: calc(100% - 32px); justify-content: space-between; bottom: 14px; }
        }
      `}</style>

      <header className="sq-topbar">
        <div className="sq-brand">
          <img
            className="sq-logo"
            src="/__mockup/images/publisher-workspace/curacity-vista-logo.png"
            alt="Curacity VISTA"
          />
          <span className="sq-brand-divider" />
          <div className="sq-publisher">
            <small>Publishing brand</small>
            <strong>Luxury Columnist</strong>
          </div>
        </div>
        <nav className="sq-nav" aria-label="Main navigation">
          <button type="button">Discover</button>
          <button type="button" className="active">Interested hotel topics</button>
          <button type="button">My Activations</button>
          <button type="button">User Profile</button>
        </nav>
        <button type="button" className="sq-user" aria-label="User profile">
          <span className="sq-avatar">LC</span>
          <span>Lucy Carter</span>
        </button>
      </header>

      <div className="sq-main">
        <div className="sq-breadcrumb">Publisher workspace <span>/</span> Interested hotel topics</div>
        <section className="sq-heading-row">
          <div>
            <p className="sq-eyebrow">Your editorial shortlist</p>
            <h1 className="sq-title">Interested hotel topics</h1>
            <p className="sq-subtitle">Keep potential stories in view and shape your publishing calendar.</p>
          </div>
          <p className="sq-updated">Last updated just now</p>
        </section>

        <section className="sq-summary" aria-label="Shortlist summary">
          <div className="sq-summary-lead">
            <div className="sq-summary-mark"><CalendarIcon /></div>
            <div><strong>Timing queue</strong><span>Your proposed editorial windows</span></div>
          </div>
          <div className="sq-metric"><strong>{topics.length}</strong><span>Interested topics</span></div>
          <div className="sq-metric"><strong>{new Set(topics.map((topic) => topic.hotel)).size}</strong><span>Hotels</span></div>
          <div className="sq-metric"><strong>{new Set(topics.map((topic) => topic.month)).size}</strong><span>Months covered</span></div>
        </section>

        <aside className="sq-note">
          <span className="sq-note-symbol">i</span>
          <span><strong>Interest is not an assignment.</strong> Your timing is a proposal for planning only. Curacity will separately assign a publisher to each activation.</span>
        </aside>

        <section className="sq-toolbar">
          <h2>Proposed publication timing</h2>
          <div className="sq-filters" role="group" aria-label="Filter by publication month">
            <span className="sq-filter-label">Show</span>
            {months.map((month) => (
              <button
                key={month}
                type="button"
                className={`sq-filter${activeMonth === month ? " selected" : ""}`}
                aria-pressed={activeMonth === month}
                onClick={() => setActiveMonth(month)}
              >
                {month}
              </button>
            ))}
          </div>
        </section>

        <div className="sq-queue">
          {groupedTopics.map(({ month, entries }) => {
            if (!entries.length) return null;
            return (
              <section className="sq-month-group" key={month}>
                <div className="sq-month-heading">
                  <h3>{month}</h3>
                  <span className="sq-month-rule" />
                  <span className="sq-month-count">{entries.length} {entries.length === 1 ? "topic" : "topics"}</span>
                </div>
                {entries.map((topic) => (
                  <article className="sq-topic" key={topic.id}>
                    <div className="sq-topic-main">
                      <img className="sq-photo" src={topic.image} alt={`${topic.hotel} setting`} />
                      <div className="sq-content">
                        <div className="sq-topic-kind"><span className="sq-kind-dot" />{topic.topic}</div>
                        <h4 className="sq-hotel">{topic.hotel}</h4>
                        <div className="sq-city">{topic.city}</div>
                      </div>
                      <div className="sq-date">
                        <div className="sq-date-label"><ClockIcon /> Proposed publication window</div>
                        <strong>{topic.dateRange}</strong>
                        <div className="sq-status">Awaiting assignment</div>
                      </div>
                      <div className="sq-actions">
                        <button className="sq-action sq-edit" type="button" onClick={() => startEdit(topic)}>
                          {editingId === topic.id ? "Editing timing" : "Edit timing"}
                        </button>
                        <button className="sq-action sq-remove" type="button" onClick={() => removeTopic(topic)}>
                          Remove interest
                        </button>
                      </div>
                    </div>
                    {editingId === topic.id && (
                      <div className="sq-edit-panel">
                        <div className="sq-edit-copy">
                          <strong>Adjust your proposed window</strong>
                          <span>{topic.note}</span>
                        </div>
                        <div className="sq-input-wrap">
                          <label htmlFor={`timing-${topic.id}`}>Publication dates</label>
                          <input
                            id={`timing-${topic.id}`}
                            value={draftRange}
                            onChange={(event) => setDraftRange(event.target.value)}
                            aria-label={`Proposed publication dates for ${topic.hotel}`}
                          />
                        </div>
                        <button className="sq-save" type="button" onClick={() => saveTiming(topic.id)}>Save timing</button>
                        <button className="sq-cancel" type="button" onClick={() => setEditingId(null)}>Cancel</button>
                      </div>
                    )}
                  </article>
                ))}
              </section>
            );
          })}
          {filteredTopics.length === 0 && (
            <div className="sq-empty">
              <strong>No topics in this month</strong>
              Your shortlist is clear here. Choose another month to keep planning.
            </div>
          )}
        </div>

        <div className="sq-footer-note">
          <strong>Made for thoughtful planning.</strong>
          <span>Proposed windows help your Curacity team understand when a story could fit.</span>
        </div>
      </div>

      {removedTopic && (
        <div className="sq-toast" role="status">
          <span>“{removedTopic.hotel}” removed from your shortlist.</span>
          <button type="button" onClick={undoRemove}>Undo</button>
        </div>
      )}
    </main>
  );
}
