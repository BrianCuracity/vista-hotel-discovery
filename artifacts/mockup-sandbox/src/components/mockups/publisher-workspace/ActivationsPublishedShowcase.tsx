import { useMemo, useState } from "react";

type Topic = "Architecture & Design" | "Wellness & Spa" | "Fine Dining" | "Arts & Culture" | "Adventure";

const published = [
  { hotel: "Aman New York", topic: "Architecture & Design" as Topic, date: "Nov 18, 2026", city: "New York, NY", image: "/__mockup/images/publisher-workspace/aman-1.webp", url: "https://luxurycolumnist.com/aman-new-york" },
  { hotel: "Lotte New York Palace", topic: "Wellness & Spa" as Topic, date: "Oct 29, 2026", city: "New York, NY", image: "/__mockup/images/publisher-workspace/lotte-1.webp", url: "https://luxurycolumnist.com/lotte-new-york-palace" },
  { hotel: "Atelier No. 8", topic: "Architecture & Design" as Topic, date: "Oct 23, 2026", city: "Copenhagen, Denmark", image: "/__mockup/images/publisher-workspace/architecture.jpg", url: "https://luxurycolumnist.com/atelier-no-8" },
  { hotel: "The Mercer House", topic: "Fine Dining" as Topic, date: "Sep 15, 2026", city: "Savannah, GA", image: "/__mockup/images/publisher-workspace/dining.jpg", url: "https://luxurycolumnist.com/mercer-house" },
  { hotel: "Hudson Sanctuary", topic: "Wellness & Spa" as Topic, date: "Aug 20, 2026", city: "Hudson Valley, NY", image: "/__mockup/images/publisher-workspace/wellness-pool.jpg", url: "https://luxurycolumnist.com/hudson-sanctuary" },
  { hotel: "Casa Lume", topic: "Arts & Culture" as Topic, date: "Jul 11, 2026", city: "Lisbon, Portugal", image: "/__mockup/images/publisher-workspace/architecture.jpg", url: "https://luxurycolumnist.com/casa-lume" },
];

const topics = ["All topics", "Architecture & Design", "Wellness & Spa", "Fine Dining", "Arts & Culture"];

const startingInterests = [
  { id: "walker-fine-dining", hotel: "Walker Hotel Greenwich Village", topic: "Fine Dining", city: "New York City, NY", timing: "Dec 22–30, 2026", image: "/__mockup/images/publisher-workspace/walker-1.webp" },
  { id: "aman-architecture", hotel: "Aman New York", topic: "Architecture & Design", city: "New York City, NY", timing: "Jan 12–28, 2027", image: "/__mockup/images/publisher-workspace/aman-1.webp" },
  { id: "lotte-wellness", hotel: "Lotte New York Palace", topic: "Wellness & Spa", city: "New York City, NY", timing: "Jan 18–31, 2027", image: "/__mockup/images/publisher-workspace/lotte-1.webp" },
  { id: "merc-house-dining", hotel: "The Mercer House", topic: "Fine Dining", city: "Savannah, GA", timing: "Feb 8–21, 2027", image: "/__mockup/images/publisher-workspace/dining.jpg" },
];

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
  if (name === "search") return <svg {...common}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>;
  if (name === "arrow") return <svg {...common}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
  if (name === "external") return <svg {...common}><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6" /></svg>;
  if (name === "calendar") return <svg {...common}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></svg>;
  return <svg {...common}><path d="M4 19V5M4 19h17M8 15l4-4 3 2 5-6" /></svg>;
}

export function ActivationsPublishedShowcase() {
  const [filter, setFilter] = useState<string>("All topics");
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"current" | "past">("current");
  const [urlCorrection, setUrlCorrection] = useState<string | null>(null);
  const [submitHotel, setSubmitHotel] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [interests, setInterests] = useState(startingInterests);
  const [editingInterest, setEditingInterest] = useState<string | null>(null);
  const [interestTiming, setInterestTiming] = useState("");
  const [removedInterest, setRemovedInterest] = useState<(typeof startingInterests)[number] | null>(null);
  const filtered = useMemo(() => published.filter((item) => {
    const matchesTopic = filter === "All topics" || item.topic === filter;
    const term = query.trim().toLowerCase();
    return matchesTopic && (!term || `${item.hotel} ${item.topic} ${item.city}`.toLowerCase().includes(term));
  }), [filter, query]);
  const counts = useMemo(() => published.reduce<Record<string, number>>((acc, item) => {
    acc[item.topic] = (acc[item.topic] || 0) + 1;
    return acc;
  }, {}), []);
  const topicColors: Record<string, string> = { "Architecture & Design": "#4857cc", "Wellness & Spa": "#2f9873", "Fine Dining": "#df9952", "Arts & Culture": "#9a6fb6" };
  const handleSubmit = (hotel: string) => setSubmitHotel(hotel);
  return (
    <main className="vista-shell">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap');
        .vista-shell{min-height:100dvh;background:#f6f5fa;color:#191b3a;font-family:Inter, sans-serif}
        .vista-shell *{box-sizing:border-box}
        .vista-shell button,.vista-shell input{font:inherit}
        .vista-shell .display{font-family:Poppins,sans-serif}
        .vista-shell .metric{font-family:'Space Grotesk',sans-serif}
        .vista-shell .appear{animation:rise .55s cubic-bezier(.2,.7,.2,1) both}
        .vista-shell .appear-delay{animation:rise .65s .1s cubic-bezier(.2,.7,.2,1) both}
        @keyframes rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
        .vista-shell button:focus-visible,.vista-shell input:focus-visible{outline:3px solid #aab3fa;outline-offset:2px}
        .vista-shell .hotel-img{transition:transform .45s cubic-bezier(.2,.7,.2,1)}
        .vista-shell .hotel-card:hover .hotel-img{transform:scale(1.035)}
        @media(max-width:800px){.vista-shell .interest-row{grid-template-columns:58px minmax(0,1fr)!important;align-items:start!important}.vista-shell .interest-row>img{width:58px!important;height:58px!important}.vista-shell .interest-actions{grid-column:2;justify-content:flex-start!important;flex-wrap:wrap}.vista-shell .interest-window{flex-basis:100%;min-width:0!important}.vista-shell .desk-grid article{flex-wrap:wrap}.vista-shell .desk-grid article>button{margin-left:109px}}
        @media(max-width:640px){.vista-shell .desktop-nav{display:none!important}.vista-shell .header-in{height:68px!important;padding-inline:16px!important}.vista-shell .header-in>div:first-child{gap:0!important}.vista-shell .header-in>div:first-child>img{width:150px!important}.vista-shell .publisher-context{display:none!important}.vista-shell .main-in{padding-inline:18px}.vista-shell .desk-grid{grid-template-columns:1fr!important}.vista-shell .desk-grid article>img{width:58px!important;height:58px!important}.vista-shell .desk-grid article>button{margin-left:73px!important}.vista-shell .stats-grid{grid-template-columns:1fr!important}.vista-shell .published-grid{grid-template-columns:1fr!important}.vista-shell .interest-row{padding-inline:14px!important}.vista-shell .interest-actions{gap:8px!important}.vista-shell .interest-actions button{min-height:40px}.vista-shell .interest-row>img{grid-row:span 2}}
      `}</style>
      <header style={{ background: "#fff", borderBottom: "1px solid #e9e8f0" }}>
        <div className="header-in" style={{ maxWidth: 1440, height: 76, margin: "0 auto", padding: "0 42px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 42 }}>
            <img src="/__mockup/images/publisher-workspace/curacity-vista-logo.png" alt="Curacity VISTA" style={{ width: 174, height: "auto", display: "block" }} />
            <nav className="desktop-nav" style={{ display: "flex", alignItems: "center", gap: 30, height: 76 }}>
              <a href="#" style={{ color: "#66677b", fontSize: 15, textDecoration: "none" }}>Discover</a>
              <a href="#" style={{ color: "#414bb3", fontWeight: 600, fontSize: 15, textDecoration: "none", height: "100%", display: "flex", alignItems: "center", borderBottom: "2px solid #414bb3" }}>My Activations</a>
            </nav>
          </div>
          <div className="publisher-context" style={{ display: "flex", alignItems: "center", gap: 13 }}>
            <div style={{ textAlign: "right", lineHeight: 1.35 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: "#262743" }}>Luxury Columnist</div>
              <div style={{ color: "#77788c", fontSize: 14 }}>Publisher workspace</div>
            </div>
            <div style={{ width: 40, height: 40, borderRadius: "50%", background: "#eae9fa", color: "#414bb3", display: "grid", placeItems: "center", fontSize: 13, fontWeight: 700 }}>LC</div>
          </div>
        </div>
      </header>

      <div className="main-in" style={{ maxWidth: 1440, margin: "0 auto", padding: "34px 42px 72px" }}>
        <div className="appear" style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 20, flexWrap: "wrap", marginBottom: 21 }}>
          <div>
            <div style={{ fontSize: 14, color: "#77788c", marginBottom: 9 }}>Publisher workspace <span style={{ padding: "0 8px", color: "#b1b0bd" }}>/</span> My Activations</div>
            <h1 className="display" style={{ fontSize: "clamp(30px, 4vw, 38px)", lineHeight: 1.2, letterSpacing: "-1.1px", margin: 0, fontWeight: 600 }}>My Activations</h1>
            <p style={{ margin: "9px 0 0", color: "#727386", fontSize: 16 }}>Committed work and the topics you’re hoping to cover, together.</p>
          </div>
        </div>

        <nav aria-label="My Activations sections" style={{ display: "flex", gap: 6, padding: 5, width: "fit-content", maxWidth: "100%", borderRadius: 11, border: "1px solid #e2e1eb", background: "#f0eff5", marginBottom: 22 }}>
          {(["current", "past"] as const).map(tab => (
            <button key={tab} aria-current={activeTab === tab ? "page" : undefined} onClick={() => setActiveTab(tab)}
              style={{ border: 0, borderRadius: 8, background: activeTab === tab ? "#fff" : "transparent", color: activeTab === tab ? "#414bb3" : "#626378", boxShadow: activeTab === tab ? "0 1px 4px rgba(25,27,58,.12)" : "none", padding: "10px 16px", fontSize: 15, fontWeight: activeTab === tab ? 700 : 600, cursor: "pointer" }}>
              {tab === "current" ? <>In progress <span style={{ marginLeft: 5, fontWeight: 500 }}>· 2</span></> : <>Past activations <span style={{ marginLeft: 5, fontWeight: 500 }}>· 6</span></>}
            </button>
          ))}
        </nav>

        {activeTab === "current" && <>
        <section className="appear-delay" style={{ borderRadius: 16, background: "linear-gradient(110deg,#22264b 0%,#313b78 100%)", padding: "25px 28px 27px", color: "#fff", boxShadow: "0 12px 28px rgba(37,39,85,.10)", marginBottom: 21, overflow: "hidden", position: "relative" }}>
          <div style={{ position: "absolute", width: 300, height: 300, borderRadius: "50%", border: "1px solid rgba(255,255,255,.08)", right: -70, top: -180, pointerEvents: "none" }} />
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20, flexWrap: "wrap", marginBottom: 20, position: "relative" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 9, fontSize: 14, fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", color: "#d7dcff" }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#f4bd65", boxShadow: "0 0 0 4px rgba(244,189,101,.15)" }} /> Active desk
              </div>
                <h2 className="display" style={{ margin: "7px 0 0", fontSize: 22, fontWeight: 600 }}>Two hotel activations committed to your publication</h2>
            </div>
            <span style={{ border: "1px solid rgba(255,255,255,.21)", color: "#f2f2ff", borderRadius: 99, padding: "7px 12px", fontSize: 14 }}>In progress · 2</span>
          </div>
          <div className="desk-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, position: "relative" }}>
            {[
              { hotel: "Walker Hotel Greenwich Village", topic: "Fine Dining", due: "Dec 28, 2026", image: "/__mockup/images/publisher-workspace/walker-1.webp", days: "Due in 12 days" },
              { hotel: "Ventana Big Sur", topic: "Adventure", due: "Jan 14, 2027", image: "/__mockup/images/publisher-workspace/adventure-forest.jpg", days: "Due in 29 days" },
            ].map((item) => (
              <article key={item.hotel} style={{ background: "rgba(255,255,255,.10)", border: "1px solid rgba(255,255,255,.15)", borderRadius: 12, padding: 12, display: "flex", gap: 15, alignItems: "center", minWidth: 0 }}>
                <img src={item.image} alt="" style={{ width: 94, height: 82, borderRadius: 8, objectFit: "cover", flexShrink: 0 }} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ color: "#cbd0fc", fontSize: 14, marginBottom: 4 }}>{item.topic} <span style={{ margin: "0 6px", opacity: .55 }}>·</span> Assigned</div>
                  <h3 style={{ margin: 0, fontSize: 17, fontWeight: 600, lineHeight: 1.35 }}>{item.hotel}</h3>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8, color: "#e2e3f6", fontSize: 14 }}><Icon name="calendar" size={15} /> Due {item.due} <span style={{ color: "#f5c56f", marginLeft: 2 }}>· {item.days}</span></div>
                </div>
                <button onClick={() => handleSubmit(item.hotel)} style={{ flexShrink: 0, border: 0, borderRadius: 8, background: "#fff", color: "#30396d", fontWeight: 700, fontSize: 14, padding: "11px 13px", cursor: "pointer" }}>Submit live URL</button>
              </article>
            ))}
          </div>
          <div style={{ marginTop: 15, color: "#c8cbea", fontSize: 14 }}>Each awarded activation is one payable article deliverable. Submit the live article URL by its due date.</div>
        </section>

        <section aria-labelledby="interested-heading" style={{ borderRadius: 16, border: "1px solid #e0dfea", background: "#fff", overflow: "hidden", marginBottom: 22 }}>
          <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 14, flexWrap: "wrap", padding: "21px 24px 17px", borderBottom: "1px solid #ecebf2" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#146082", fontSize: 14, fontWeight: 700, letterSpacing: ".04em", textTransform: "uppercase", marginBottom: 5 }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#1682a8" }} /> Your shortlist
              </div>
              <h2 id="interested-heading" className="display" style={{ fontSize: 24, lineHeight: 1.25, margin: 0, fontWeight: 600, letterSpacing: "-.4px", color: "#222441" }}>Interested hotels <span style={{ display: "inline-grid", placeItems: "center", verticalAlign: "middle", minWidth: 27, height: 25, padding: "0 7px", marginLeft: 4, borderRadius: 99, background: "#e7f4fa", color: "#146082", font: "600 14px Inter,sans-serif" }}>{interests.length}</span></h2>
              <p style={{ margin: "5px 0 0", color: "#77788c", fontSize: 15 }}>These are interests you’ve expressed—not assignments. Curacity confirms activations separately.</p>
            </div>
            <button onClick={() => setNotice("Open Discover to explore more hotel topics.")} style={{ border: "1px solid #d5d7e8", background: "#fff", color: "#414bb3", borderRadius: 8, padding: "10px 14px", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>Find more topics <Icon name="arrow" size={15} /></button>
          </header>
          <div className="interest-list">
            {interests.map(item => (
              <article key={item.id} className="interest-row" style={{ display: "grid", gridTemplateColumns: "72px minmax(0,1fr) auto", gap: 14, alignItems: "center", padding: "13px 22px", borderBottom: "1px solid #f0eff5" }}>
                <img src={item.image} alt="" style={{ width: 72, height: 64, borderRadius: 8, objectFit: "cover", display: "block" }} />
                <div style={{ minWidth: 0 }}>
                  <h3 style={{ margin: 0, fontFamily: "Poppins,sans-serif", fontSize: 17, lineHeight: 1.35, fontWeight: 650, color: "#252744" }}>{item.hotel}</h3>
                  <div style={{ marginTop: 3, color: "#77788c", fontSize: 14 }}>{item.city}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap", marginTop: 6 }}>
                    <span style={{ color: "#146082", fontSize: 14, fontWeight: 600 }}>{item.topic}</span>
                    <span style={{ color: "#a7a8b6", fontSize: 14 }}>·</span>
                    <span style={{ color: "#77788c", fontSize: 14 }}>Awaiting assignment</span>
                  </div>
                </div>
                <div className="interest-actions" style={{ display: "flex", alignItems: "center", gap: 12, justifyContent: "end" }}>
                  <div className="interest-window" style={{ minWidth: 142, color: "#626378", fontSize: 14 }}>
                    <span style={{ display: "block", color: "#77788c", marginBottom: 2 }}>Proposed timing</span>
                    <strong style={{ color: "#252744", fontWeight: 600 }}>{item.timing}</strong>
                  </div>
                  <button aria-label={`Edit timing for ${item.hotel} · ${item.topic}`} onClick={() => { setEditingInterest(item.id); setInterestTiming(item.timing); }} style={{ border: "1px solid #d9d9e7", background: "#fff", color: "#414bb3", borderRadius: 8, minHeight: 40, padding: "8px 12px", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>Edit timing</button>
                  <button aria-label={`Remove interest for ${item.hotel} · ${item.topic}`} onClick={() => { setRemovedInterest(item); setInterests(current => current.filter(i => i.id !== item.id)); window.setTimeout(() => setRemovedInterest(current => current?.id === item.id ? null : current), 5000); }} style={{ border: 0, background: "transparent", color: "#77788c", padding: "8px 2px", fontSize: 14, textDecoration: "underline", textUnderlineOffset: 3, cursor: "pointer" }}>Remove</button>
                </div>
              </article>
            ))}
            {!interests.length && <div style={{ padding: "27px 24px", color: "#626378" }}><strong style={{ display: "block", color: "#252744", marginBottom: 4 }}>Your shortlist is clear.</strong>Express interest in a hotel topic from Discover and it will appear here.</div>}
          </div>
          {removedInterest && <div role="status" style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", padding: "12px 20px", background: "#f2f1f8", color: "#44455d", fontSize: 14 }}>
            <span>Removed {removedInterest.hotel} · {removedInterest.topic}</span>
            <button onClick={() => { setInterests(current => [removedInterest, ...current]); setRemovedInterest(null); }} style={{ border: 0, background: "transparent", color: "#414bb3", fontWeight: 700, textDecoration: "underline", cursor: "pointer" }}>Undo</button>
          </div>}
        </section>
        </>}

        {activeTab === "past" && <>
        <section className="appear stats-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1.45fr", gap: 18, marginBottom: 24 }}>
          <div style={{ background: "#fff", border: "1px solid #ebeaf1", borderRadius: 14, padding: "19px 22px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20 }}>
            <div>
              <div style={{ color: "#747589", fontSize: 14, marginBottom: 5 }}>Published this year</div>
              <div className="metric" style={{ fontSize: 31, fontWeight: 600, letterSpacing: "-1px" }}>06 <span style={{ fontSize: 15, color: "#818295", fontFamily: "Inter", fontWeight: 500, letterSpacing: 0 }}>articles</span></div>
            </div>
            <div style={{ width: 43, height: 43, borderRadius: 12, background: "#e3f4eb", color: "#14633e", display: "grid", placeItems: "center" }}><Icon name="chart" size={21} /></div>
          </div>
          <div style={{ background: "#fff", border: "1px solid #ebeaf1", borderRadius: 14, padding: "17px 21px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, gap: 12 }}>
              <div style={{ fontSize: 15, fontWeight: 700 }}>Coverage by topic</div>
              <div style={{ fontSize: 14, color: "#797a8d" }}>Jan — Dec 2026</div>
            </div>
            <div style={{ width: "100%", height: 10, background: "#f0eff5", borderRadius: 99, overflow: "hidden", display: "flex", marginBottom: 12 }}>
              {Object.entries(counts).map(([topic, count]) => <div key={topic} title={`${topic}: ${count}`} style={{ width: `${count / 6 * 100}%`, background: topicColors[topic], height: "100%" }} />)}
            </div>
            <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "8px 18px" }}>
              {Object.entries(counts).map(([topic, count]) => <div key={topic} style={{ display: "flex", alignItems: "center", gap: 7, color: "#626378", fontSize: 14 }}><span style={{ width: 8, height: 8, borderRadius: "50%", background: topicColors[topic] }} />{topic} <span style={{ color: "#252744", fontWeight: 700 }}>{count}</span></div>)}
            </div>
          </div>
        </section>

        <section style={{ background: "#fff", border: "1px solid #e9e8f0", borderRadius: 16, overflow: "hidden" }}>
          <div style={{ padding: "23px 25px 0", borderBottom: "1px solid #eeedf3" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "start", flexWrap: "wrap" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 9, color: "#14633e", fontSize: 14, fontWeight: 700, marginBottom: 7 }}>
                  <span style={{ width: 8, height: 8, background: "#32976c", borderRadius: "50%" }} /> EDITORIAL ARCHIVE
                </div>
                <h2 className="display" style={{ fontSize: 25, margin: 0, fontWeight: 600, letterSpacing: "-.5px" }}>Published articles</h2>
                <p style={{ color: "#797a8d", fontSize: 15, margin: "6px 0 17px" }}>Your live coverage, collected and ready to revisit.</p>
              </div>
              <div style={{ position: "relative", minWidth: 245, marginTop: 6 }}>
                <span style={{ position: "absolute", left: 12, top: 12, color: "#8d8e9e" }}><Icon name="search" size={17} /></span>
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search hotel or topic" aria-label="Search published articles" style={{ width: "100%", border: "1px solid #dfdee8", borderRadius: 9, height: 42, padding: "0 12px 0 38px", color: "#252744", background: "#fff", fontSize: 14 }} />
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
              <span style={{ padding: "10px 14px 11px", borderBottom: "2px solid #14633e", color: "#14633e", fontSize: 15, fontWeight: 600 }}>Published articles <span style={{ marginLeft: 5, color: "#85869a", fontWeight: 500 }}>6</span></span>
            </div>
          </div>
          <div style={{ padding: "17px 25px 19px", display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap", background: "#fcfbfd", borderBottom: "1px solid #eeedf3" }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
              <span style={{ color: "#78798c", fontSize: 14, marginRight: 2 }}>Topic</span>
              {topics.map((topic) => <button key={topic} onClick={() => setFilter(topic)} style={{ border: filter === topic ? "1px solid #c7cafa" : "1px solid #e5e4ec", background: filter === topic ? "#eeefff" : "#fff", color: filter === topic ? "#414bb3" : "#696a7c", borderRadius: 99, padding: "7px 12px", cursor: "pointer", fontSize: 14, fontWeight: filter === topic ? 600 : 500 }}>{topic}</button>)}
            </div>
            <div style={{ color: "#77788c", fontSize: 14 }}>{filtered.length} of 6 articles</div>
          </div>
          {filtered.length ? <div className="published-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 16, padding: 21 }}>
            {filtered.map((item, index) => (
              <article key={item.hotel} className="hotel-card" style={{ border: "1px solid #e9e8f0", borderRadius: 12, overflow: "hidden", background: "#fff", animation: `rise .5s ${index * .06}s both` }}>
                <div style={{ height: 174, overflow: "hidden", background: "#e8e7ee" }}><img className="hotel-img" src={item.image} alt={item.hotel} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /></div>
                <div style={{ padding: "16px 16px 15px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 9 }}>
                    <span style={{ background: "#e3f4eb", color: "#14633e", borderRadius: 99, padding: "5px 9px", fontSize: 14, fontWeight: 600 }}>Published</span>
                    <span style={{ color: "#76778b", fontSize: 14 }}>{item.date}</span>
                  </div>
                  <h3 style={{ fontFamily: "Poppins,sans-serif", fontSize: 17, lineHeight: 1.35, margin: "0 0 4px", fontWeight: 600, color: "#222441" }}>{item.hotel}</h3>
                  <div style={{ color: "#77788c", fontSize: 14, marginBottom: 13 }}>{item.city}</div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, paddingTop: 12, borderTop: "1px solid #efedf4" }}>
                    <span style={{ fontSize: 14, color: "#5f6074" }}>{item.topic}</span>
                    <button onClick={() => window.open(item.url, "_blank", "noopener,noreferrer")} style={{ display: "inline-flex", alignItems: "center", gap: 5, border: 0, background: "transparent", color: "#414bb3", fontWeight: 700, cursor: "pointer", padding: 2, fontSize: 14 }}>View live article <Icon name="external" size={15} /></button>
                  </div>
                  <button onClick={() => setUrlCorrection(item.hotel)} style={{ display: "block", border: 0, padding: "10px 0 0", color: "#77788c", background: "transparent", textDecoration: "underline", textUnderlineOffset: 3, fontSize: 14, cursor: "pointer" }}>Correct URL</button>
                </div>
              </article>
            ))}
          </div> : <div style={{ padding: "54px 20px 60px", textAlign: "center" }}>
            <div style={{ width: 52, height: 52, borderRadius: 16, background: "#f0eff9", color: "#414bb3", display: "grid", placeItems: "center", margin: "0 auto 14px" }}><Icon name="search" size={22} /></div>
            <h3 className="display" style={{ margin: "0 0 6px", fontSize: 19 }}>No articles found</h3>
            <p style={{ margin: "0 0 18px", color: "#77788c", fontSize: 15 }}>Try a different search or topic filter.</p>
            <button onClick={() => { setFilter("All topics"); setQuery(""); }} style={{ border: "1px solid #d6d5e5", background: "#fff", color: "#414bb3", borderRadius: 8, padding: "9px 13px", fontWeight: 600, cursor: "pointer" }}>Clear filters</button>
          </div>}
          <footer style={{ borderTop: "1px solid #eeedf3", padding: "14px 24px", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, color: "#77788c", fontSize: 14 }}>
            <span>One published article represents one completed activation deliverable.</span>
            <span>Showing {filtered.length} of 6</span>
          </footer>
        </section>
        </>}
        {notice && <div role="status" style={{ position: "fixed", bottom: 24, right: 24, background: "#24274d", color: "#fff", padding: "13px 18px", borderRadius: 10, boxShadow: "0 8px 26px rgba(25,27,58,.22)", zIndex: 20, fontSize: 15 }}>{notice}</div>}
      </div>

      {editingInterest && <div role="dialog" aria-modal="true" aria-label="Edit proposed timing" onClick={() => setEditingInterest(null)} style={{ position: "fixed", inset: 0, background: "rgba(22,24,49,.42)", display: "grid", placeItems: "center", zIndex: 30, padding: 20 }}>
        <form onSubmit={event => { event.preventDefault(); setInterests(current => current.map(item => item.id === editingInterest ? { ...item, timing: interestTiming } : item)); setEditingInterest(null); setNotice("Your proposed timing has been updated."); window.setTimeout(() => setNotice(""), 3200); }} onClick={event => event.stopPropagation()} style={{ width: "min(460px,100%)", background: "#fff", borderRadius: 15, padding: 25, boxShadow: "0 18px 60px rgba(25,27,58,.22)" }}>
          <div style={{ color: "#146082", fontWeight: 700, fontSize: 14, marginBottom: 8 }}>INTERESTED TOPIC</div>
          <h2 className="display" style={{ margin: "0 0 7px", fontSize: 23 }}>Edit proposed timing</h2>
          <p style={{ color: "#77788c", fontSize: 15, margin: "0 0 18px" }}>This is a planning preference, not a confirmed publication date.</p>
          <label style={{ display: "block", color: "#55566b", fontSize: 14, fontWeight: 600, marginBottom: 7 }}>Timing window</label>
          <input required value={interestTiming} onChange={event => setInterestTiming(event.target.value)} style={{ width: "100%", height: 43, border: "1px solid #dfdee8", borderRadius: 8, padding: "0 12px", color: "#33354e", fontSize: 14 }} />
          <div style={{ display: "flex", justifyContent: "end", gap: 9, marginTop: 22 }}>
            <button type="button" onClick={() => setEditingInterest(null)} style={{ border: "1px solid #dfdee8", background: "#fff", borderRadius: 8, padding: "10px 14px", color: "#55566b", fontWeight: 600, cursor: "pointer" }}>Cancel</button>
            <button type="submit" style={{ border: 0, background: "#414bb3", borderRadius: 8, padding: "10px 15px", color: "#fff", fontWeight: 600, cursor: "pointer" }}>Save timing</button>
          </div>
        </form>
      </div>}
      {urlCorrection && <div role="dialog" aria-modal="true" aria-label="Correct published article URL" onClick={() => setUrlCorrection(null)} style={{ position: "fixed", inset: 0, background: "rgba(22,24,49,.42)", display: "grid", placeItems: "center", zIndex: 30, padding: 20 }}>
        <div onClick={(event) => event.stopPropagation()} style={{ width: "min(460px,100%)", background: "#fff", borderRadius: 15, padding: 25, boxShadow: "0 18px 60px rgba(25,27,58,.22)" }}>
          <div style={{ color: "#14633e", fontWeight: 700, fontSize: 14, marginBottom: 8 }}>PUBLISHED ARTICLE</div>
          <h2 className="display" style={{ margin: "0 0 7px", fontSize: 23 }}>Correct article URL</h2>
          <p style={{ color: "#77788c", fontSize: 15, margin: "0 0 18px" }}>Update the live URL for <strong style={{ color: "#34354e" }}>{urlCorrection}</strong>. Published article links are view-only unless corrected here.</p>
          <label style={{ display: "block", color: "#55566b", fontSize: 14, fontWeight: 600, marginBottom: 7 }}>New live article URL</label>
          <input defaultValue={published.find((item) => item.hotel === urlCorrection)?.url} style={{ width: "100%", height: 43, border: "1px solid #dfdee8", borderRadius: 8, padding: "0 12px", color: "#33354e", fontSize: 14 }} />
          <div style={{ display: "flex", justifyContent: "end", gap: 9, marginTop: 22 }}>
            <button onClick={() => setUrlCorrection(null)} style={{ border: "1px solid #dfdee8", background: "#fff", borderRadius: 8, padding: "10px 14px", color: "#55566b", fontWeight: 600, cursor: "pointer" }}>Cancel</button>
            <button onClick={() => { setUrlCorrection(null); setNotice("URL correction submitted for review."); window.setTimeout(() => setNotice(""), 3200); }} style={{ border: 0, background: "#414bb3", borderRadius: 8, padding: "10px 15px", color: "#fff", fontWeight: 600, cursor: "pointer" }}>Submit correction</button>
          </div>
        </div>
      </div>}
      {submitHotel && <div role="dialog" aria-modal="true" aria-label="Submit live article URL" onClick={() => setSubmitHotel(null)} style={{ position: "fixed", inset: 0, background: "rgba(22,24,49,.42)", display: "grid", placeItems: "center", zIndex: 30, padding: 20 }}>
        <form onSubmit={(event) => { event.preventDefault(); setSubmitHotel(null); setNotice("Live article URL submitted for " + submitHotel + "."); window.setTimeout(() => setNotice(""), 3200); }} onClick={(event) => event.stopPropagation()} style={{ width: "min(460px,100%)", background: "#fff", borderRadius: 15, padding: 25, boxShadow: "0 18px 60px rgba(25,27,58,.22)" }}>
          <div style={{ color: "#6031a5", fontWeight: 700, fontSize: 14, marginBottom: 8 }}>ASSIGNED ACTIVATION</div>
          <h2 className="display" style={{ margin: "0 0 7px", fontSize: 23 }}>Submit your live article</h2>
          <p style={{ color: "#77788c", fontSize: 15, margin: "0 0 18px" }}>One live article URL completes the payable deliverable for <strong style={{ color: "#34354e" }}>{submitHotel}</strong>.</p>
          <label style={{ display: "block", color: "#55566b", fontSize: 14, fontWeight: 600, marginBottom: 7 }}>Live article URL</label>
          <input required type="url" placeholder="https://your-publication.com/article" style={{ width: "100%", height: 43, border: "1px solid #dfdee8", borderRadius: 8, padding: "0 12px", color: "#33354e", fontSize: 14 }} />
          <div style={{ display: "flex", justifyContent: "end", gap: 9, marginTop: 22 }}>
            <button type="button" onClick={() => setSubmitHotel(null)} style={{ border: "1px solid #dfdee8", background: "#fff", borderRadius: 8, padding: "10px 14px", color: "#55566b", fontWeight: 600, cursor: "pointer" }}>Cancel</button>
            <button type="submit" style={{ border: 0, background: "#414bb3", borderRadius: 8, padding: "10px 15px", color: "#fff", fontWeight: 600, cursor: "pointer" }}>Submit live URL</button>
          </div>
        </form>
      </div>}
    </main>
  );
}
