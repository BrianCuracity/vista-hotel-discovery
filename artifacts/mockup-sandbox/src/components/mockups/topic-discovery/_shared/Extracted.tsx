import { useState } from "react";
import curacityLogo from "./assets/curacity-vista.svg";
export function DiscoveryImage({ src, alt, className = "", fallbackLabel = "Illustrative image unavailable" }: {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string>();
  if (!src || failedSrc === src) {
    return <div className={`hd-image-fallback ${className}`} role="img" aria-label={fallbackLabel}><span>{fallbackLabel}</span></div>;
  }
  return <img className={`hd-image ${className}`} src={src} alt={alt} loading="lazy" decoding="async" onError={() => setFailedSrc(src)} />;
}

export function Header({ savedCount, navigate }: { savedCount: number; navigate: (path: string) => void }) {
  return (
    <header className="hd-header">
      <button className="hd-brand" onClick={() => navigate("/")} aria-label="Curacity home">
        <img src={curacityLogo} alt="Curacity VISTA" />
      </button>
      <nav className="hd-nav" aria-label="Main navigation">
        <button onClick={() => navigate("/")}>Discover</button>
        <button className="hd-nav-save" onClick={() => navigate("/saved")}>Saved Hotels <span className="hd-count">{savedCount}</span></button>
        <button onClick={() => navigate("/content")}>My Activations</button>
        <button className="hd-nav-profile" onClick={() => navigate("/profile")}>User Profile</button>
        <a className="hd-original" href="/reference">Original<br className="hd-mobile-break" /> experience</a>
      </nav>
    </header>
  );
}

