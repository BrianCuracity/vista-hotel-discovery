import { Component, useEffect, useState } from "react";
import type { ReactNode } from "react";
import OriginalApp from "./App";
import DiscoveryApp from "./hotel-discovery/DiscoveryApp";

const isReference = () => window.location.pathname.startsWith("/reference") || window.location.pathname === "/admin";

class DiscoveryBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return <div className="hd-app"><main className="hd-shell hd-empty" role="alert">
      <h1>Discovery couldn’t load.</h1>
      <p>Please reload the page to try again. Your saved hotels remain in this browser.</p>
      <button className="hd-primary-button" onClick={() => window.location.assign("/")}>Reload discovery</button>
    </main></div>;
    return this.props.children;
  }
}

export default function WorkspaceApp() {
  const [reference, setReference] = useState(isReference);
  useEffect(() => {
    const onPopState = () => setReference(isReference());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  if (reference) return <>
    <aside className="reference-banner" aria-label="Original prototype">
      <span>Original experience · retained for comparison</span>
      <nav><a href="/reference">Original home</a><a href="/reference/admin">Publication preview</a><a href="/">New discovery ↗</a></nav>
    </aside>
    <OriginalApp />
  </>;
  return <DiscoveryBoundary><DiscoveryApp /></DiscoveryBoundary>;
}
