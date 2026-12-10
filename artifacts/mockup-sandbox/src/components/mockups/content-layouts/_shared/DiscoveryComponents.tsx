import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type Ref } from "react";
import type { Destination, Hotel, Topic } from "./catalog";
import type { SearchResult, SearchSuggestion } from "./search";
import { getSuggestions, parseSearch } from "./search";
import type { CoverageHistory } from "./contentModel";
import { CoverageNotice } from "./Coverage";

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
        <img src="/__mockup/images/content-layouts/curacity-vista.svg" alt="Curacity VISTA" />
      </button>
      <nav className="hd-nav" aria-label="Main navigation">
        <button onClick={() => navigate("/")}>Discover</button>
        <button className="hd-nav-save" onClick={() => navigate("/saved")}>Saved Hotels <span className="hd-count">{savedCount}</span></button>
        <button onClick={() => navigate("/content")}>My Content</button>
        <button className="hd-nav-profile" onClick={() => navigate("/profile")}>User Profile</button>
        <a className="hd-original" href="/reference">Original<br className="hd-mobile-break" /> experience</a>
      </nav>
    </header>
  );
}

export function UniversalSearch({ onSearch, initialValue = "" }: { onSearch: (criteria: ReturnType<typeof parseSearch>) => void; initialValue?: string }) {
  const [value, setValue] = useState(initialValue);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const suggestions = useMemo(() => getSuggestions(value.trim()), [value]);
  useEffect(() => { setValue(initialValue); setOpen(false); setActiveIndex(-1); }, [initialValue]);
  useEffect(() => {
    if (open && activeIndex >= 0) document.getElementById(`${listId}-option-${activeIndex}`)?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open, listId]);
  const groups: SearchSuggestion["group"][] = ["Topics", "Destinations", "Hotels", "Suggested combined searches"];
  const selectSuggestion = (suggestion: SearchSuggestion) => {
    setValue(suggestion.label);
    setOpen(false);
    setActiveIndex(-1);
    onSearch(suggestion.criteria);
  };
  const submit = () => {
    if (activeIndex >= 0 && suggestions[activeIndex]) {
      selectSuggestion(suggestions[activeIndex]);
      return;
    }
    setOpen(false);
    onSearch(parseSearch(value));
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" && suggestions.length) {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => (index + 1) % suggestions.length);
    } else if (event.key === "ArrowUp" && suggestions.length) {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => index <= 0 ? suggestions.length - 1 : index - 1);
    } else if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    } else if (event.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
    }
  };
  return (
    <div className="hd-search-wrap" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) { setOpen(false); setActiveIndex(-1); }
    }}>
      <form className="hd-search" role="search" onSubmit={(event) => { event.preventDefault(); submit(); }}>
        <SearchGlyph />
        <input
          ref={inputRef}
          role="combobox"
          value={value}
          placeholder="Search hotels, topics, or destinations"
          aria-label="Search hotels, topics, or destinations"
          aria-autocomplete="list"
          aria-expanded={open && suggestions.length > 0}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={open && activeIndex >= 0 ? `${listId}-option-${activeIndex}` : undefined}
          onChange={(event) => { setValue(event.target.value); setActiveIndex(-1); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
        <button className="hd-search-submit" type="submit">Explore</button>
      </form>
      {open && suggestions.length > 0 && (
        <div className="hd-suggestions" id={listId} role="listbox" aria-label="Search suggestions">
          {groups.map((group) => {
            const groupItems = suggestions.map((item, index) => ({ item, index })).filter(({ item }) => item.group === group);
            if (!groupItems.length) return null;
            return <div className="hd-suggestion-group" key={group}>
              <div className="hd-suggestion-heading">{group}</div>
              {groupItems.map(({ item, index }) => (
                <button className="hd-suggestion" type="button" tabIndex={-1} role="option" aria-selected={activeIndex === index} id={`${listId}-option-${index}`} key={`${item.group}-${item.id}`} onMouseDown={(event) => event.preventDefault()} onClick={() => selectSuggestion(item)}>
                  <span><strong>{item.label}</strong><small>{item.description}</small></span>
                  <span className="hd-suggestion-type">{item.group === "Suggested combined searches" ? "Combined" : "Explore"}</span>
                </button>
              ))}
            </div>;
          })}
        </div>
      )}
      <p className="hd-hero-note">Search by what makes a stay exceptional—or by where it is.</p>
    </div>
  );
}

export function TopicDoor({ topic, onClick }: { topic: Topic; onClick: () => void }) {
  return <button className="hd-collection-card" onClick={onClick}>
    <DiscoveryImage src={topic.image} alt={`${topic.name}, an illustrative hotel experience`} />
    <span className="hd-collection-copy"><h2>{topic.name}</h2><p>{topic.description}</p></span>
  </button>;
}

export function DestinationDoor({ destination, onClick }: { destination: Destination; onClick: () => void }) {
  return <button className="hd-collection-card" onClick={onClick}>
    <DiscoveryImage src={destination.image} alt={`Illustrative view representing ${destination.name}`} />
    <span className="hd-collection-copy"><h2>{destination.name}</h2><p>{destination.description}</p></span>
  </button>;
}

export function ResultCard({ result, saved, onSave, onOpen, history }: { result: SearchResult; saved: boolean; onSave: () => void; onOpen: () => void; history: CoverageHistory }) {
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

export function HotelName({ hotel }: { hotel: Hotel }) {
  return <>{hotel.name}</>;
}
