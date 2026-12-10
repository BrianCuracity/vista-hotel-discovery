import { useMemo, useState } from "react";

type Hotel = {
  id: string;
  name: string;
  market: string;
  topic: string;
  window: string;
  image: string;
  fact: string;
  detail: string;
  category: string;
};

const initialHotels: Hotel[] = [
  {
    id: "walker",
    name: "Walker Hotel Greenwich Village",
    market: "New York, NY",
    topic: "Historic city stays",
    window: "Spring 2025",
    image: "/__mockup/images/publisher-workspace/walker-1.webp",
    fact: "A 1920s-inspired stay on a quiet Greenwich Village block.",
    detail: "An intimate, 113-room boutique hotel with art deco references and a distinctly residential feel.",
    category: "City escapes",
  },
  {
    id: "aman",
    name: "Aman New York",
    market: "New York, NY",
    topic: "Wellness retreats",
    window: "Summer 2025",
    image: "/__mockup/images/publisher-workspace/aman-1.webp",
    fact: "A 25,000-square-foot spa occupies three floors of the Crown Building.",
    detail: "A tranquil urban retreat with a 20-metre pool, private spa houses and a central garden terrace.",
    category: "Wellness",
  },
  {
    id: "lotte",
    name: "Lotte New York Palace",
    market: "New York, NY",
    topic: "Grand hotel landmarks",
    window: "Autumn 2025",
    image: "/__mockup/images/publisher-workspace/lotte-1.webp",
    fact: "The hotel pairs the historic Villard Houses with a 55-storey tower.",
    detail: "A landmark Midtown address known for its courtyard, Beaux-Arts architecture and city views.",
    category: "City escapes",
  },
  {
    id: "mercer",
    name: "The Mercer House",
    market: "Savannah, GA",
    topic: "Design-led hideaways",
    window: "Spring 2025",
    image: "/__mockup/images/publisher-workspace/dining.jpg",
    fact: "A thoughtful, intimate setting rooted in Savannah's historic district.",
    detail: "A characterful Southern stay with a strong sense of place and a quietly confident design point of view.",
    category: "Design",
  },
  {
    id: "atelier",
    name: "Atelier No. 8",
    market: "Hudson Valley, NY",
    topic: "Design-led hideaways",
    window: "Summer 2025",
    image: "/__mockup/images/publisher-workspace/architecture.jpg",
    fact: "A contemporary architectural retreat framed by the surrounding landscape.",
    detail: "An independent escape where sculptural architecture and restorative quiet do the talking.",
    category: "Design",
  },
  {
    id: "ventana",
    name: "Ventana Big Sur",
    market: "Big Sur, CA",
    topic: "Wild coast escapes",
    window: "Autumn 2025",
    image: "/__mockup/images/publisher-workspace/adventure-forest.jpg",
    fact: "Set across 160 acres of redwood forest and rugged Pacific coastline.",
    detail: "A secluded retreat where forest trails, dramatic coastline and open-air experiences lead the stay.",
    category: "Nature",
  },
];

function Icon({
  name,
  size = 18,
}: {
  name: "search" | "chevron" | "arrow" | "calendar" | "more" | "close" | "filter" | "check" | "spark";
  size?: number;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };
  if (name === "search")
    return <svg {...common}><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.2 4.2" /></svg>;
  if (name === "chevron")
    return <svg {...common}><path d="m9 18 6-6-6-6" /></svg>;
  if (name === "arrow")
    return <svg {...common}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
  if (name === "calendar")
    return <svg {...common}><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M7.5 3v4M16.5 3v4M3.5 9.5h17" /></svg>;
  if (name === "more")
    return <svg {...common}><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></svg>;
  if (name === "close")
    return <svg {...common}><path d="m6 6 12 12M18 6 6 18" /></svg>;
  if (name === "filter")
    return <svg {...common}><path d="M4 6h16M7 12h10m-7 6h4" /><circle cx="8" cy="6" r="1.4" fill="currentColor" /><circle cx="15" cy="12" r="1.4" fill="currentColor" /></svg>;
  if (name === "check")
    return <svg {...common}><path d="m5 12 4 4L19 6" /></svg>;
  return <svg {...common}><path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z" /><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" /></svg>;
}

export function ShortlistCompactLedger() {
  const [hotels, setHotels] = useState(initialHotels);
  const [selectedId, setSelectedId] = useState("aman");
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("All topics");
  const [market, setMarket] = useState("All markets");
  const [editingWindow, setEditingWindow] = useState(false);
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState("Interested");
  const [menuOpen, setMenuOpen] = useState(false);

  const selected = hotels.find((hotel) => hotel.id === selectedId) ?? hotels[0];
  const topics = useMemo(() => ["All topics", ...Array.from(new Set(hotels.map((hotel) => hotel.topic)))], [hotels]);
  const markets = useMemo(() => ["All markets", ...Array.from(new Set(hotels.map((hotel) => hotel.market)))], [hotels]);
  const visibleHotels = hotels.filter((hotel) => {
    const matchesQuery = `${hotel.name} ${hotel.market} ${hotel.topic}`.toLowerCase().includes(query.toLowerCase());
    return matchesQuery && (topic === "All topics" || hotel.topic === topic) && (market === "All markets" || hotel.market === market);
  });

  const removeHotel = (id: string) => {
    const nextHotels = hotels.filter((hotel) => hotel.id !== id);
    setHotels(nextHotels);
    if (selectedId === id) setSelectedId(nextHotels[0]?.id ?? "");
    setMenuOpen(false);
  };

  const updateWindow = (windowName: string) => {
    setHotels((items) => items.map((hotel) => hotel.id === selected?.id ? { ...hotel, window: windowName } : hotel));
    setEditingWindow(false);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2200);
  };

  const selectRow = (hotel: Hotel) => {
    setSelectedId(hotel.id);
    setEditingWindow(false);
    setSaved(false);
    setMenuOpen(false);
  };

  return (
    <main className="vista-page">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap');
        .vista-page { --ink:#191b3a; --muted:#73758d; --line:#e9e8f0; --canvas:#f6f5fa; --indigo:#4658db; --teal:#146082; min-height:100vh; background:var(--canvas); color:var(--ink); font-family:Inter, sans-serif; font-size:16px; }
        .vista-page * { box-sizing:border-box; }
        .vista-display { font-family:Poppins, sans-serif; }
        .vista-number { font-family:'Space Grotesk', sans-serif; font-variant-numeric:tabular-nums; }
        .vista-button { border:0; cursor:pointer; font:inherit; transition:background .18s ease, transform .18s ease, border-color .18s ease; }
        .vista-button:active { transform:translateY(1px); }
        .vista-select:focus, .vista-search:focus, .vista-input:focus { outline:3px solid rgba(70,88,219,.16); border-color:#aab1f2; }
        .ledger-row { transition:background .16s ease, box-shadow .16s ease; }
        .ledger-row:hover { background:#fafaff; }
        .ledger-row.is-selected { background:#f1f2ff; box-shadow:inset 3px 0 0 #4658db; }
        .ledger-row:focus-visible { outline:3px solid rgba(70,88,219,.2); outline-offset:-3px; }
        @keyframes arrive { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        .arrive { animation:arrive .42s ease both; }
        @media (max-width: 980px) { .workspace-grid { grid-template-columns:1fr !important; } .inspector { position:static !important; } }
        @media (max-width: 700px) { .top-header { padding:0 18px !important; } .brand-subtitle { display:none !important; } .page-body { padding:22px 16px 48px !important; } .page-title-row { align-items:flex-start !important; flex-direction:column; gap:18px !important; } .workspace-grid { display:flex !important; flex-direction:column; } .ledger-wrap { overflow-x:auto; } .ledger-table { min-width:760px; } .toolbar { align-items:stretch !important; flex-direction:column; } .toolbar-controls { flex-wrap:wrap; } .inspector-image { height:210px !important; } }
      `}</style>

      <header className="top-header" style={{ height: 74, background: "#fff", borderBottom: "1px solid #e9e8f0", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 48px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 35 }}>
          <img src="/__mockup/images/publisher-workspace/curacity-vista-logo.png" alt="Curacity VISTA" style={{ width: 164, height: "auto", display: "block" }} />
          <div className="brand-subtitle" style={{ borderLeft: "1px solid #e4e3ec", paddingLeft: 25, color: "#73758d", fontSize: 14, letterSpacing: ".01em" }}>Publisher workspace</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 23 }}>
          <button className="vista-button" aria-label="Help" style={{ color: "#676980", background: "transparent", padding: 7, fontSize: 14 }}>Help &amp; support</button>
          <span style={{ width: 1, height: 26, background: "#e9e8f0" }} />
          <button className="vista-button" aria-label="Open account menu" style={{ display: "flex", alignItems: "center", gap: 10, color: "#191b3a", background: "transparent", padding: 4 }}>
            <span style={{ width: 34, height: 34, borderRadius: "50%", display: "grid", placeItems: "center", background: "#e7e9fb", color: "#414bb3", fontSize: 13, fontWeight: 700 }}>LC</span>
            <span style={{ fontSize: 14, fontWeight: 600 }}>Luxury Columnist</span>
            <span style={{ color: "#85869a", transform: "rotate(90deg)" }}><Icon name="chevron" size={15} /></span>
          </button>
        </div>
      </header>

      <div className="page-body" style={{ maxWidth: 1512, margin: "0 auto", padding: "34px 48px 70px" }}>
        <div style={{ color: "#777990", fontSize: 14, marginBottom: 20, display: "flex", alignItems: "center", gap: 9 }}>
          <span>Workspace</span><Icon name="chevron" size={13} /><span style={{ color: "#414bb3", fontWeight: 600 }}>Interested hotel topics</span>
        </div>

        <section className="page-title-row" style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 27 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 9 }}>
              <span style={{ height: 25, width: 4, borderRadius: 4, background: "#4658db" }} />
              <span style={{ fontSize: 14, color: "#6b6d84", fontWeight: 600, letterSpacing: ".055em", textTransform: "uppercase" }}>Your editorial shortlist</span>
            </div>
            <h1 className="vista-display" style={{ fontSize: 31, lineHeight: 1.25, letterSpacing: "-.035em", margin: 0, fontWeight: 600 }}>Interested hotel topics</h1>
            <p style={{ color: "#72748b", fontSize: 16, margin: "9px 0 0", lineHeight: 1.6 }}>A clear view of the stays you’d like to explore for an upcoming story.</p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 9, color: "#74768d", fontSize: 14, paddingBottom: 4 }}>
            <span style={{ display: "grid", placeItems: "center", width: 28, height: 28, borderRadius: "50%", background: "#e8e8f3", color: "#585b79" }}><Icon name="check" size={15} /></span>
            <span>Last updated <strong className="vista-number" style={{ color: "#353752", fontWeight: 600 }}>today</strong></span>
          </div>
        </section>

        <section style={{ display: "flex", alignItems: "center", gap: 14, background: "#eaf3f8", border: "1px solid #d7e7ef", borderRadius: 10, padding: "14px 18px", marginBottom: 25 }}>
          <span style={{ color: "#146082", flex: "0 0 auto" }}><Icon name="spark" size={19} /></span>
          <p style={{ margin: 0, color: "#25475a", fontSize: 14, lineHeight: 1.6 }}>
            <strong style={{ color: "#174b64" }}>Interest isn’t an assignment.</strong> Curacity will separately match each opportunity with a publisher. Your shortlist helps us understand what fits Luxury Columnist.
          </p>
          <button className="vista-button" style={{ marginLeft: "auto", background: "transparent", color: "#386378", padding: 4 }} aria-label="Dismiss information" onClick={(e) => e.currentTarget.parentElement?.remove()}><Icon name="close" size={16} /></button>
        </section>

        <nav aria-label="Shortlist sections" style={{ display: "flex", alignItems: "center", gap: 28, borderBottom: "1px solid #dedde8", marginBottom: 22 }}>
          {["Interested", "Assigned", "Published"].map((tab) => (
            <button key={tab} className="vista-button" onClick={() => setActiveTab(tab)} style={{ position: "relative", padding: "0 1px 13px", background: "transparent", color: activeTab === tab ? "#414bb3" : "#787a90", fontSize: 15, fontWeight: activeTab === tab ? 600 : 500 }}>
              {tab}
              {tab === "Interested" && <span className="vista-number" style={{ background: activeTab === tab ? "#e9eaff" : "#ecebf2", borderRadius: 11, padding: "2px 7px", marginLeft: 8, fontSize: 12, color: activeTab === tab ? "#414bb3" : "#73758a" }}>{hotels.length}</span>}
              {activeTab === tab && <span style={{ position: "absolute", height: 2, background: "#4658db", bottom: -1, left: 0, right: 0, borderRadius: 2 }} />}
            </button>
          ))}
        </nav>

        {activeTab !== "Interested" ? (
          <section style={{ minHeight: 340, display: "grid", placeItems: "center", background: "#fff", border: "1px solid #e8e7ef", borderRadius: 12, textAlign: "center", padding: 30 }}>
            <div style={{ maxWidth: 390 }}>
              <div style={{ margin: "0 auto 16px", width: 48, height: 48, borderRadius: 15, background: "#f0eff8", color: "#62658a", display: "grid", placeItems: "center" }}><Icon name="calendar" size={21} /></div>
              <h2 className="vista-display" style={{ margin: "0 0 8px", fontSize: 20 }}>Your {activeTab.toLowerCase()} opportunities</h2>
              <p style={{ margin: 0, color: "#74768c", lineHeight: 1.65, fontSize: 15 }}>This view is ready for when Curacity updates your publisher status. Interested hotels remain separate from confirmed assignments.</p>
              <button className="vista-button" onClick={() => setActiveTab("Interested")} style={{ marginTop: 20, background: "#4658db", color: "#fff", borderRadius: 7, padding: "10px 16px", fontSize: 14, fontWeight: 600 }}>Return to interested</button>
            </div>
          </section>
        ) : (
          <div className="workspace-grid" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.75fr) minmax(330px, .85fr)", gap: 22, alignItems: "start" }}>
            <section className="arrive" style={{ background: "#fff", border: "1px solid #e8e7ef", borderRadius: 12, overflow: "hidden", boxShadow: "0 3px 12px rgba(29,29,66,.025)" }}>
              <div style={{ padding: "19px 21px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <h2 className="vista-display" style={{ margin: 0, fontSize: 18, fontWeight: 600, letterSpacing: "-.02em" }}>Shortlist ledger</h2>
                  <div style={{ color: "#7d7f93", marginTop: 5, fontSize: 14 }}>Compare your selected properties at a glance</div>
                </div>
                <button className="vista-button" onClick={() => { setTopic("All topics"); setMarket("All markets"); setQuery(""); }} style={{ display: "flex", gap: 7, alignItems: "center", background: "#f7f7fb", color: "#676981", border: "1px solid #e7e6ef", borderRadius: 7, padding: "8px 11px", fontSize: 13, fontWeight: 600 }}><Icon name="filter" size={15} /> Reset</button>
              </div>
              <div className="toolbar" style={{ display: "flex", alignItems: "center", gap: 11, padding: "0 21px 17px" }}>
                <label style={{ position: "relative", flex: "1 1 190px", minWidth: 170 }}>
                  <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#87899d", display: "flex" }}><Icon name="search" size={17} /></span>
                  <input className="vista-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search hotels" aria-label="Search hotels" style={{ width: "100%", height: 39, border: "1px solid #e5e4ed", borderRadius: 7, padding: "0 12px 0 38px", color: "#191b3a", font: "14px Inter, sans-serif", background: "#fff" }} />
                </label>
                <div className="toolbar-controls" style={{ display: "flex", gap: 9 }}>
                  <select className="vista-select" aria-label="Filter by topic" value={topic} onChange={(e) => setTopic(e.target.value)} style={{ height: 39, minWidth: 138, border: "1px solid #e5e4ed", borderRadius: 7, padding: "0 29px 0 11px", background: "#fff", color: "#555770", font: "14px Inter, sans-serif" }}>
                    {topics.map((item) => <option key={item}>{item}</option>)}
                  </select>
                  <select className="vista-select" aria-label="Filter by market" value={market} onChange={(e) => setMarket(e.target.value)} style={{ height: 39, minWidth: 132, border: "1px solid #e5e4ed", borderRadius: 7, padding: "0 29px 0 11px", background: "#fff", color: "#555770", font: "14px Inter, sans-serif" }}>
                    {markets.map((item) => <option key={item}>{item}</option>)}
                  </select>
                </div>
              </div>

              <div className="ledger-wrap">
                <table className="ledger-table" style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                  <thead>
                    <tr style={{ background: "#f8f8fb", borderTop: "1px solid #eeedf3", borderBottom: "1px solid #eeedf3" }}>
                      <th style={{ padding: "11px 14px 11px 20px", width: "44%", color: "#77798e", fontSize: 12, fontWeight: 700, letterSpacing: ".065em", textTransform: "uppercase" }}>Hotel &amp; market</th>
                      <th style={{ padding: "11px 12px", width: "22%", color: "#77798e", fontSize: 12, fontWeight: 700, letterSpacing: ".065em", textTransform: "uppercase" }}>Matched topic</th>
                      <th style={{ padding: "11px 12px", width: "20%", color: "#77798e", fontSize: 12, fontWeight: 700, letterSpacing: ".065em", textTransform: "uppercase" }}>Proposed window</th>
                      <th style={{ padding: "11px 17px 11px 10px", color: "#77798e", fontSize: 12, fontWeight: 700, letterSpacing: ".065em", textTransform: "uppercase" }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleHotels.map((hotel) => (
                      <tr key={hotel.id} className={`ledger-row ${selected?.id === hotel.id ? "is-selected" : ""}`} onClick={() => selectRow(hotel)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectRow(hotel); } }} tabIndex={0} aria-selected={selected?.id === hotel.id} style={{ borderBottom: "1px solid #efeff4", cursor: "pointer" }}>
                        <td style={{ padding: "13px 10px 13px 20px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                            <img src={hotel.image} alt="" style={{ width: 55, height: 49, objectFit: "cover", borderRadius: 6, flex: "0 0 auto", background: "#eeedf3" }} />
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontSize: 14, lineHeight: 1.4, fontWeight: 600, color: "#282a48" }}>{hotel.name}</div>
                              <div style={{ color: "#7b7d91", fontSize: 13, marginTop: 4 }}>{hotel.market}</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: "12px", color: "#50526c", fontSize: 13, lineHeight: 1.45 }}>{hotel.topic}</td>
                        <td style={{ padding: "12px", color: "#4d4f68", fontSize: 13, whiteSpace: "nowrap" }}>{hotel.window}</td>
                        <td style={{ padding: "12px 16px 12px 10px" }}><span style={{ whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 6, background: "#e7f4fa", color: "#146082", borderRadius: 20, padding: "5px 9px", fontSize: 12, fontWeight: 600 }}><span style={{ width: 6, height: 6, borderRadius: "50%", background: "#2b86aa" }} />Interested</span></td>
                      </tr>
                    ))}
                    {visibleHotels.length === 0 && <tr><td colSpan={4} style={{ textAlign: "center", padding: "48px 20px", color: "#74768c", fontSize: 14 }}>No hotels match those filters. Try a different topic or market.</td></tr>}
                  </tbody>
                </table>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 20px", color: "#7a7c91", fontSize: 13 }}>
                <span>Showing <strong className="vista-number" style={{ color: "#44465f" }}>{visibleHotels.length}</strong> of <strong className="vista-number" style={{ color: "#44465f" }}>{hotels.length}</strong> interested hotels</span>
                <span style={{ display: "flex", alignItems: "center", gap: 5, color: "#88899d" }}>Select a row to inspect <Icon name="arrow" size={14} /></span>
              </div>
            </section>

            <aside className="inspector arrive" aria-label="Selected hotel details" style={{ position: "sticky", top: 18, background: "#fff", border: "1px solid #e8e7ef", borderRadius: 12, overflow: "hidden", boxShadow: "0 3px 12px rgba(29,29,66,.025)", animationDelay: ".08s" }}>
              {selected ? <>
                <div style={{ height: 48, padding: "0 17px", borderBottom: "1px solid #eeedf3", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#73758a", fontSize: 13, fontWeight: 600, letterSpacing: ".01em" }}><span style={{ width: 7, height: 7, borderRadius: "50%", background: "#4658db" }} />Quick inspector</div>
                  <div style={{ position: "relative" }}>
                    <button className="vista-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="More hotel actions" style={{ display: "grid", placeItems: "center", width: 30, height: 30, borderRadius: 6, color: "#73758a", background: menuOpen ? "#f3f3f8" : "transparent" }}><Icon name="more" size={18} /></button>
                    {menuOpen && <div style={{ position: "absolute", right: 0, top: 35, width: 180, padding: 5, background: "#fff", border: "1px solid #e7e6ef", borderRadius: 8, boxShadow: "0 8px 24px rgba(25,27,58,.12)", zIndex: 2 }}>
                      <button className="vista-button" onClick={() => removeHotel(selected.id)} style={{ width: "100%", textAlign: "left", padding: "10px 11px", borderRadius: 5, background: "transparent", color: "#a23c4a", fontSize: 14 }}>Remove from shortlist</button>
                    </div>}
                  </div>
                </div>
                <img className="inspector-image" src={selected.image} alt={`${selected.name} property`} style={{ width: "100%", height: 207, objectFit: "cover", display: "block", background: "#ecebf2" }} />
                <div style={{ padding: "18px 19px 19px" }}>
                  <div style={{ display: "flex", gap: 7, alignItems: "center", color: "#71738a", fontSize: 13, marginBottom: 8 }}>
                    <span>{selected.market}</span><span style={{ color: "#b2b3c0" }}>·</span><span>{selected.category}</span>
                  </div>
                  <h2 className="vista-display" style={{ fontSize: 21, lineHeight: 1.35, letterSpacing: "-.025em", margin: 0, fontWeight: 600 }}>{selected.name}</h2>
                  <div style={{ marginTop: 15, padding: "13px 14px", background: "#f6f6fb", border: "1px solid #eeedf5", borderRadius: 8 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: "#666982", letterSpacing: ".06em", textTransform: "uppercase", marginBottom: 6 }}>Standout fact</div>
                    <p style={{ color: "#3c3e59", fontSize: 14, lineHeight: 1.55, margin: 0 }}>{selected.fact}</p>
                  </div>
                  <p style={{ fontSize: 14, lineHeight: 1.6, color: "#74768a", margin: "13px 0 17px" }}>{selected.detail}</p>

                  <div style={{ borderTop: "1px solid #eeedf3", paddingTop: 15 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#555770", fontSize: 14, fontWeight: 600 }}><Icon name="calendar" size={16} /> Proposed timing</div>
                      {!editingWindow && <button className="vista-button" onClick={() => setEditingWindow(true)} style={{ background: "transparent", color: "#4658db", fontSize: 13, fontWeight: 600, padding: "3px 0" }}>Edit interest</button>}
                    </div>
                    {editingWindow ? (
                      <div style={{ display: "flex", gap: 8 }}>
                        <select className="vista-input" defaultValue={selected.window} aria-label="Proposed timing" style={{ flex: 1, height: 39, border: "1px solid #dedde9", borderRadius: 7, background: "#fff", color: "#383a55", padding: "0 10px", font: "14px Inter, sans-serif" }}>
                          {["Spring 2025", "Summer 2025", "Autumn 2025", "Winter 2025", "Flexible"].map((option) => <option key={option}>{option}</option>)}
                        </select>
                        <button className="vista-button" onClick={(e) => { const select = e.currentTarget.parentElement?.querySelector("select"); if (select) updateWindow(select.value); }} style={{ background: "#4658db", color: "#fff", borderRadius: 7, padding: "0 13px", fontSize: 13, fontWeight: 600 }}>Save</button>
                        <button className="vista-button" onClick={() => setEditingWindow(false)} aria-label="Cancel timing edit" style={{ border: "1px solid #e4e3ec", background: "#fff", color: "#72748b", borderRadius: 7, padding: "0 10px" }}><Icon name="close" size={15} /></button>
                      </div>
                    ) : (
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#fbfbfd", border: "1px solid #ecebf2", borderRadius: 7, padding: "10px 11px" }}>
                        <span style={{ color: "#383a55", fontSize: 14, fontWeight: 500 }}>{selected.window}</span>
                        {saved ? <span style={{ color: "#28734e", fontSize: 13, display: "flex", gap: 5, alignItems: "center" }}><Icon name="check" size={14} /> Saved</span> : <span style={{ color: "#85869a", fontSize: 12 }}>Your preference</span>}
                      </div>
                    )}
                  </div>

                  <div style={{ marginTop: 16, background: "#f0f6f8", borderRadius: 8, padding: "11px 12px", display: "flex", gap: 9, alignItems: "flex-start" }}>
                    <span style={{ color: "#146082", marginTop: 1 }}><Icon name="check" size={15} /></span>
                    <p style={{ margin: 0, color: "#416071", fontSize: 13, lineHeight: 1.5 }}>Your interest is noted. Curacity assignment is a separate step and is not confirmed yet.</p>
                  </div>
                  <button className="vista-button" onClick={() => removeHotel(selected.id)} style={{ marginTop: 18, width: "100%", height: 40, border: "1px solid #e7e6ee", borderRadius: 7, color: "#686a80", background: "#fff", fontSize: 14, fontWeight: 600 }}>Remove interest</button>
                </div>
              </> : (
                <div style={{ padding: "58px 25px", textAlign: "center", color: "#77798e" }}>
                  <div style={{ margin: "0 auto 15px", width: 42, height: 42, borderRadius: 13, display: "grid", placeItems: "center", background: "#f0eff8" }}><Icon name="spark" size={20} /></div>
                  <div className="vista-display" style={{ color: "#363852", fontWeight: 600 }}>Your shortlist is clear</div>
                  <p style={{ fontSize: 14, lineHeight: 1.6 }}>Add a hotel topic to see its story details here.</p>
                </div>
              )}
            </aside>
          </div>
        )}

        <footer style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "1px solid #e3e2eb", marginTop: 31, paddingTop: 18, color: "#838599", fontSize: 13 }}>
          <span>Curacity VISTA <span style={{ color: "#b0b1bf" }}>·</span> Editorial partnerships, thoughtfully matched.</span>
          <button className="vista-button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} style={{ color: "#686a81", background: "transparent", fontSize: 13, padding: 5 }}>Back to top ↑</button>
        </footer>
      </div>
    </main>
  );
}
