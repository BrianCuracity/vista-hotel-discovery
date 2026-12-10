import { useEffect, useRef, useState } from "react";
import { _Directory } from "./Current";
import { publishingBrands, type Opportunity } from "./_data";
import "./_left-navigation.css";

type Destination = "Discover" | "Interested hotel topics" | "My Activations" | "User Profile";
type GlyphName = "discover" | "interest" | "articles" | "user" | "collapse" | "menu" | "close";

function Glyph({ name }: { name: GlyphName }) {
  const paths: Record<GlyphName, string> = {
    discover: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM16 8l-2.5 5.5L8 16l2.5-5.5L16 8Z",
    interest: "M6 4h12v17l-6-4-6 4V4Z",
    articles: "M7 3h10l4 4v14H7V3ZM17 3v5h4M3 7v14M11 12h6M11 16h6",
    user: "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a8 8 0 0 1 16 0v2",
    collapse: "M14 8l-4 4 4 4M4 3h16v18H4V3Z",
    menu: "M4 6h16M4 12h16M4 18h16",
    close: "m6 6 12 12M6 18 18 6",
  };
  return <svg className="pn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}

export default function LeftNavigation() {
  const [brandId, setBrandId] = useState(publishingBrands[0].id);
  const [page, setPage] = useState<Destination>("Discover");
  const [workspace, setWorkspace] = useState<"Publisher" | "Curacity Admin">("Publisher");
  const [interests, setInterests] = useState<Record<string, Opportunity[]>>({});
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const brand = publishingBrands.find(item => item.id === brandId) ?? publishingBrands[0];
  const saved = interests[brandId] ?? [];
  const title = workspace === "Curacity Admin" ? "Curacity Admin" : page;

  useEffect(() => {
    if (menuOpen) drawer.current?.showModal();
    else if (drawer.current?.open) drawer.current.close();
  }, [menuOpen]);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const closeOnDesktop = () => { if (media.matches) setMenuOpen(false); };
    media.addEventListener("change", closeOnDesktop);
    return () => media.removeEventListener("change", closeOnDesktop);
  }, []);

  function navigate(next: Destination) {
    setPage(next);
    setWorkspace("Publisher");
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function saveInterest(item: Opportunity) {
    setInterests(current => {
      const existing = current[brandId] ?? [];
      return existing.some(entry => entry.id === item.id) ? current : { ...current, [brandId]: [...existing, item] };
    });
  }

  function sidebar(mobile = false) {
    const items: { title: Destination; icon: GlyphName }[] = [
      { title: "Discover", icon: "discover" },
      { title: "Interested hotel topics", icon: "interest" },
      { title: "My Activations", icon: "articles" },
    ];
    return <div className="pn-sidebar-inner">
      {mobile && <button className="pn-drawer-close" onClick={() => setMenuOpen(false)} aria-label="Close navigation"><Glyph name="close" /></button>}
      <button className="pn-logo" aria-label="Curacity Vista — Discover" onClick={() => navigate("Discover")}>
        <img className="pn-hide-collapsed" src="/__mockup/images/curated-results/curacity-vista.svg" alt="Curacity VISTA" />
        <span className="pn-monogram" aria-hidden="true">C.</span>
      </button>
      <p className="pn-workspace-label pn-hide-collapsed">The publisher workspace</p>
      <label className="pn-brand-picker pn-hide-collapsed">
        <span>Publishing brand</span>
        <select aria-label="Switch publishing brand" value={brandId} onChange={event => setBrandId(event.target.value)}>
          {publishingBrands.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
        </select>
      </label>
      <button className="pn-compact-brand" aria-label={`Publishing brand: ${brand.name}. Expand navigation to switch.`} title={brand.name} onClick={() => setCollapsed(false)}>{brand.name.split(" ").map(word => word[0]).join("").slice(0, 2)}</button>
      <nav className="pn-nav" aria-label="Publisher navigation">
        {items.map(item => <button key={item.title} className="pn-nav-button" title={item.title} aria-label={item.title === "Interested hotel topics" ? `${item.title}, ${saved.length}` : item.title} aria-current={workspace === "Publisher" && page === item.title ? "page" : undefined} onClick={() => navigate(item.title)}>
          <Glyph name={item.icon} />
          <span className="pn-nav-title pn-hide-collapsed">{item.title}</span>
          {item.title === "Interested hotel topics" && <span className="pn-badge pn-hide-collapsed" aria-hidden="true">{saved.length}</span>}
        </button>)}
      </nav>
      <div className="pn-sidebar-bottom">
        <button className="pn-nav-button pn-profile" title="User Profile" aria-label="User Profile" aria-current={workspace === "Publisher" && page === "User Profile" ? "page" : undefined} onClick={() => navigate("User Profile")}><Glyph name="user" /><span className="pn-nav-title pn-hide-collapsed">User Profile</span></button>
        {!mobile && <button className="pn-collapse" onClick={() => setCollapsed(value => !value)} aria-label={collapsed ? "Expand navigation" : "Collapse navigation"} aria-expanded={!collapsed}><Glyph name="collapse" /><span className="pn-hide-collapsed">Collapse navigation</span></button>}
      </div>
    </div>;
  }

  return <div className={`publisher-navigation pn-left${collapsed ? " pn-is-collapsed" : ""}`}>
    <aside className="pn-sidebar" aria-label="Workspace sidebar">{sidebar()}</aside>
    <div className="pn-main">
      <header className="pn-mobile-header">
        <img src="/__mockup/images/curated-results/curacity-vista.svg" alt="Curacity VISTA" />
        <button ref={menuButton} onClick={() => setMenuOpen(true)} aria-expanded={menuOpen} aria-controls="pn-navigation-drawer"><Glyph name="menu" /> Menu</button>
      </header>
      <header className="pn-topbar">
        <div className="pn-context-switch" role="group" aria-label="Workspace view">
          {(["Publisher", "Curacity Admin"] as const).map(view => <button key={view} aria-pressed={workspace === view} onClick={() => { setWorkspace(view); setMenuOpen(false); }}>{view}</button>)}
        </div>
      </header>
      <div className="pn-page-label"><span>{title}</span></div>
      {workspace === "Publisher" && page === "Discover" ? <_Directory brandName={brand.name} onInterest={saveInterest} /> :
        <main className="pn-local-page" key={title}>
          <p className="db-eyebrow">{brand.name}</p>
          <h1>{title}</h1>
          {workspace === "Curacity Admin" ? <div className="pn-local-empty"><h2>A separate workspace</h2><p>This concept previews publisher navigation. Admin tools are not included here; no workspace or account changes have been made.</p><button className="pn-return" onClick={() => navigate("Discover")}>Back to publisher view</button></div> :
            page === "Interested hotel topics" ? <>
              <p>Your expressed interests for {brand.name}. Curacity assigns articles separately.</p>
              {saved.length > 0 ? <ul className="pn-interest-list">{saved.map(item => <li key={item.id}><div><h2>{item.hotel}</h2><p>{item.topic} · {item.city}</p></div><button onClick={() => { if (window.confirm(`Remove interest in ${item.topic} at ${item.hotel}?`)) setInterests(current => ({ ...current, [brandId]: (current[brandId] ?? []).filter(entry => entry.id !== item.id) })); }}>Remove interest</button></li>)}</ul> :
                <div className="pn-local-empty"><h2>A place for the stories that interest you</h2><p>Express interest in a hotel topic in Discover and it will appear here. Expressing interest is not an assignment.</p><button className="pn-return" onClick={() => navigate("Discover")}>Discover hotels</button></div>}
              {saved.length > 0 && <button className="pn-return" onClick={() => navigate("Discover")}>Keep discovering</button>}
            </> :
              page === "My Activations" ? <div className="pn-local-empty"><h2>No activations in this preview</h2><p>This is where you manage articles you have committed to deliver. Expressing interest in a hotel topic does not create an activation.</p><button className="pn-return" onClick={() => navigate("Discover")}>Back to Discover</button></div> :
                <div className="pn-local-empty"><h2>Your publisher profile</h2><p>Selected publishing brand: <strong>{brand.name}</strong></p><p>Account details are not connected in this navigation preview. You can switch publishing brands in the sidebar.</p><button className="pn-return" onClick={() => navigate("Discover")}>Back to Discover</button></div>}
        </main>}
    </div>
    <dialog ref={drawer} id="pn-navigation-drawer" className="pn-drawer" aria-label="Publisher navigation" onCancel={() => setMenuOpen(false)} onClose={() => { setMenuOpen(false); menuButton.current?.focus(); }}>{sidebar(true)}</dialog>
  </div>;
}
