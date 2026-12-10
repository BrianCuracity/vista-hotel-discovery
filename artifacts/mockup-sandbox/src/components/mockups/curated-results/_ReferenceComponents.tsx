// Snapshot extracted from DiscoveryComponents.tsx; main application is not imported.
import {useState, type Ref} from "react";
import { type SearchResult } from "./_fixtures";
const curacityLogo="/__mockup/images/curated-results/curacity-vista.svg";
const CoverageNotice=(_props: {history: unknown;hotelId:string;compact?:boolean})=>null;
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

export function SearchGlyph() {
  return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none"><circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.6"/><path d="m16 16 4.2 4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>;
}

export function HeartGlyph({ filled = false }: { filled?: boolean }) {
  return <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"}><path d="M20.4 4.9a5.1 5.1 0 0 0-7.2 0l-1.2 1.2-1.2-1.2a5.1 5.1 0 0 0-7.2 7.2l1.2 1.2L12 21l7.2-7.7 1.2-1.2a5.1 5.1 0 0 0 0-7.2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/></svg>;
}

export function PhotoSaveButton({ hotelName, saved, onSave, className = "", buttonRef }: {
  hotelName: string;
  saved: boolean;
  onSave: () => void;
  className?: string;
  buttonRef?: Ref<HTMLButtonElement>;
}) {
  return <button
    ref={buttonRef}
    type="button"
    className={`hd-save hd-photo-save ${className}`.trim()}
    aria-label={saved ? `Remove ${hotelName} from saved hotels` : `Save ${hotelName}`}
    aria-pressed={saved}
    onClick={onSave}
  ><HeartGlyph filled={saved} /></button>;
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

export function ResultCard({ result, saved, onSave, onOpen, history }: { result: SearchResult; saved: boolean; onSave: () => void; onOpen: () => void; history: unknown }) {
  const location = [result.hotel.city, result.hotel.region, result.hotel.country].filter((part, index, all) => part && all.indexOf(part) === index).join(", ");
  return (
    <article className="hd-result">
      <div className="hd-result-image-wrap">
        <button className="hd-photo-open" onClick={onOpen} aria-label={`View ${result.hotel.name}`}>
          <DiscoveryImage src={result.association.featuredImage} alt={`Illustrative ${result.topic.name} experience at ${result.hotel.name}`} fallbackLabel={`${result.topic.name} image unavailable`} className="hd-result-image" />
        </button>
        <PhotoSaveButton className="hd-card-save" hotelName={result.hotel.name} saved={saved} onSave={onSave} />
      </div>
      <div className="hd-result-info">
        <span className="hd-result-topic">{result.topic.name}</span>
        <CoverageNotice history={history} hotelId={result.hotel.id} compact />
        <div><h2><button className="hd-hotel-name" onClick={onOpen}>{result.hotel.name}</button></h2><p className="hd-result-location">{location}</p></div>
        <button className="hd-result-link" onClick={onOpen}>View hotel ↗</button>
        <p className="hd-result-fact">“{result.association.differentiatingFact}”</p>
        <p className="hd-source-note">{result.association.source.label} · Illustrative, not verified</p>
      </div>
    </article>
  );
}

