import { useEffect, useMemo, useRef, useState } from "react";
import "../_group.css";
import { Header, DiscoveryImage } from "./Extracted";
import { categories, findTopics, sourceTopics, type Category, type SourceTopic } from "./taxonomy";
import architectureImage from "./assets/architecture.jpg";
import adventureImage from "./assets/adventure.jpg";
import cultureImage from "./assets/culture.jpg";
import diningImage from "./assets/dining.jpg";
import heroImage from "./assets/hero.jpg";
import sustainabilityImage from "./assets/sustainability.jpg";
import wellnessImage from "./assets/wellness-pool.jpg";
import boutiqueImage from "./assets/visual-boutique.jpg";
import spaImage from "./assets/visual-spa.jpg";
import beachImage from "./assets/visual-beach.jpg";
import rooftopImage from "./assets/visual-rooftop.jpg";
import "./visual-topics.css";

const hotelCategories = categories.filter((category) => category.domain === "Hotels");
const curatedIds = [
  "bc392adf-a607-4284-9474-f2287954871e",
  "6971c902-09ec-48d4-8599-0e2e7aa1abd1",
  "40fa0744-2b28-4d18-a0ba-7a08bda461f1",
  "9d2a2264-29ff-4d53-aeb9-c15d3ad09f90",
  "33d06985-bd34-44f9-8d88-769748bb6376",
  "6a2732ab-da69-4521-903e-3379e8d37c8d",
  "702320cd-8243-47ef-84c0-a69b6fba2af9",
  "9063b916-6104-4381-a20c-42069ab7c205",
  "603f8fcc-8107-4447-877c-ead98fccb40a",
];
const featuredTopics = curatedIds.map((id) => {
  const topic = sourceTopics.find((record) => record.topic_id === id);
  if (!topic) throw new Error(`Missing featured source topic: ${id}`);
  return topic;
});

function imageFor(topic: SourceTopic) {
  const text = `${topic.topic_name} ${topic.category_name}`.toLowerCase();
  if (/boutique|historic/.test(text)) return boutiqueImage;
  if (/rooftop|skyline/.test(text)) return rooftopImage;
  if (/beach|ocean|marina/.test(text)) return beachImage;
  if (/notable pools|plunge pools|swim-up/.test(text)) return wellnessImage;
  if (/spa|meditation|wellness|retreat/.test(topic.topic_name.toLowerCase())) return spaImage;
  if (/hiking|ski|surf|diving|fishing|stargazing|adventure|activities|recreation/.test(text)) return adventureImage;
  if (/dining|drink|bar|nightlife|culinary|restaurant/.test(text)) return diningImage;
  if (/wellness|spa|retreat|pool|fitness/.test(text)) return wellnessImage;
  if (/adventure|activity|outdoor|sport|excursion/.test(text)) return adventureImage;
  if (/sustain|eco|green|nature/.test(text)) return sustainabilityImage;
  if (/culture|historic|heritage|art|local|neighborhood/.test(text)) return cultureImage;
  if (/design|architecture|hotel & accommodation|hotel styles|room|suite/.test(text)) return architectureImage;
  return heroImage;
}

function ArrowIcon() {
  return <svg aria-hidden="true" viewBox="0 0 20 20" fill="none"><path d="M4 10h11m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function SearchIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><circle cx="10.8" cy="10.8" r="6.6" stroke="currentColor" strokeWidth="1.6"/><path d="m16 16 4.2 4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>;
}

function TopicCard({ topic, selected, onSelect }: { topic: SourceTopic; selected: boolean; onSelect: () => void }) {
  const category = categories.find((item) => item.category_id === topic.category_id)!;
  return <button className="vt-card" type="button" data-topic-id={topic.topic_id} onClick={onSelect} aria-pressed={selected}>
    <span className="vt-card-image"><DiscoveryImage src={imageFor(topic)} alt={`Illustrative image for ${topic.topic_name}`} />
      <span className="vt-card-label"><span>{topic.topic_name}</span><span className="vt-card-arrow"><ArrowIcon /></span></span>
    </span>
    <span className="vt-card-category">{category.proposedLabel}</span>
  </button>;
}

function TopicCards({ topics, selectedId, onSelect }: { topics: SourceTopic[]; selectedId: string; onSelect: (topic: SourceTopic) => void }) {
  if (!topics.length) return <div className="vt-empty" role="status">
    <span className="vt-empty-mark" aria-hidden="true">—</span>
    <h3>No topics found</h3>
    <p>Try a different phrase or browse all hotel topics.</p>
  </div>;
  return <div className="vt-grid">{topics.map((topic) => <TopicCard key={topic.topic_id} topic={topic} selected={selectedId === topic.topic_id} onSelect={() => onSelect(topic)} />)}</div>;
}

function CategoryChoices({ activeId, onChoose, onAll, categories: choices = hotelCategories }: {
  activeId: string;
  onChoose: (category: Category) => void;
  onAll?: () => void;
  categories?: Category[];
}) {
  return <div className="vt-category-list" role="group" aria-label="Filter topics by category">
    {onAll && <button type="button" className={`vt-category-button ${!activeId ? "is-active" : ""}`} aria-pressed={!activeId} onClick={onAll}>All hotel topics</button>}
    {choices.map((category) => <button type="button" key={category.category_id} className={`vt-category-button ${activeId === category.category_id ? "is-active" : ""}`} aria-pressed={activeId === category.category_id} onClick={() => onChoose(category)}>
      <span>{category.proposedLabel}</span><span className="vt-category-chevron" aria-hidden="true">↗</span>
    </button>)}
  </div>;
}

export function VisualTopics({ variant }: { variant: "rail" | "gallery" }) {
  const [query, setQuery] = useState("");
  const [activeCategoryId, setActiveCategoryId] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<SourceTopic | null>(null);
  const [feedback, setFeedback] = useState("");
  const selectionRef = useRef<HTMLElement>(null);
  const categoryRef = useRef<HTMLDivElement>(null);
  const isRail = variant === "rail";
  const activeCategory = hotelCategories.find((category) => category.category_id === activeCategoryId);
  const filteredTopics = useMemo(() => findTopics(query, "Hotels", activeCategoryId), [query, activeCategoryId]);
  const searchActive = query.trim().length > 0;

  const resetBrowse = () => {
    setActiveCategoryId("");
    setQuery("");
    setShowAll(false);
    setSelectedTopic(null);
  };
  const chooseCategory = (category: Category) => {
    setActiveCategoryId(category.category_id);
    setShowAll(true);
    setSelectedTopic(null);
  };
  const displayedTopics = searchActive || activeCategoryId
    ? filteredTopics
    : showAll ? findTopics("", "Hotels") : featuredTopics;

  useEffect(() => {
    if (!selectedTopic) return;
    selectionRef.current?.focus({ preventScroll: true });
    selectionRef.current?.scrollIntoView({ block: "center", behavior: "auto" });
  }, [selectedTopic]);
  useEffect(() => {
    if (isRail || !activeCategoryId) return;
    categoryRef.current?.focus({ preventScroll: true });
    categoryRef.current?.scrollIntoView({ block: "start", behavior: "auto" });
  }, [activeCategoryId, isRail]);

  return <div className={`hd-app vt-app ${isRail ? "vt-rail-app" : "vt-gallery-app"}`}>
    <Header savedCount={0} navigate={(path) => { if (path === "/") resetBrowse(); setFeedback(`This preview stays on topic discovery. ${path === "/" ? "Home" : "Navigation"} is not connected here.`); }} />
    <main className="vt-shell">
      <div className="vt-intro-row">
        <div className="vt-intro">
          <p className="vt-kicker">A story starts somewhere</p>
          <h1>Find your next <em>hotel story.</em></h1>
          <p className="vt-intro-copy">Choose the detail, place, or feeling you want to write about.</p>
        </div>
        <div className="vt-intro-note"><span className="vt-note-rule" />A little inspiration for your next angle</div>
      </div>
      <div className="vt-search-row">
        <label className="vt-search" htmlFor={`vt-search-${variant}`}>
          <SearchIcon />
          <span className="vt-sr-only">Search hotel topics</span>
          <input id={`vt-search-${variant}`} type="search" value={query} onChange={(event) => { const value = event.target.value; setQuery(value); if (value.trim()) setShowAll(true); else if (!activeCategoryId) setShowAll(false); setSelectedTopic(null); }} placeholder="Search hotel topics, experiences, or categories" autoComplete="off" />
          {query && <button type="button" className="vt-clear-search" onClick={() => { setQuery(""); if (!activeCategoryId) setShowAll(false); }} aria-label="Clear topic search">Clear</button>}
        </label>
        {!isRail && <button type="button" className="vt-all-link" onClick={() => { resetBrowse(); setShowAll(true); }}>Browse all topics <span aria-hidden="true">→</span></button>}
      </div>
      {feedback && <p className="vt-feedback" role="status">{feedback}</p>}

      {isRail ? <section className="vt-rail-layout" aria-label="Hotel topic collection">
        <aside className="vt-rail">
          <div className="vt-rail-heading"><span>Browse by</span><span>Category</span></div>
          <CategoryChoices activeId={activeCategoryId} onChoose={chooseCategory} onAll={() => { resetBrowse(); setShowAll(true); }} />
          <p className="vt-rail-foot">11 ways into the story</p>
        </aside>
        <div className="vt-results">
          <div className="vt-section-heading">
            <div><span className="vt-section-eyebrow">{activeCategory ? activeCategory.proposedLabel : searchActive ? "Search results" : showAll ? "The full collection" : "A few places to begin"}</span>
              <h2>{activeCategory ? "Explore this angle" : searchActive ? "Topics for your search" : showAll ? "All hotel topics" : "Featured topics"}</h2></div>
            {!activeCategoryId && !searchActive && !showAll && <button className="vt-text-action" onClick={() => setShowAll(true)} type="button">See all hotel topics <span aria-hidden="true">→</span></button>}
            {(activeCategoryId || searchActive || showAll) && <button className="vt-text-action" onClick={resetBrowse} type="button">Reset view <span aria-hidden="true">↺</span></button>}
          </div>
          {!searchActive && !activeCategoryId && !showAll && <p className="vt-subnote">A curated sample, not a popularity ranking.</p>}
          <TopicCards topics={displayedTopics} selectedId={selectedTopic?.topic_id ?? ""} onSelect={setSelectedTopic} />
        </div>
      </section> : <section className="vt-gallery-sequence" aria-label="Hotel topic collection">
        <div className="vt-section-heading vt-feature-heading">
          <div><span className="vt-section-eyebrow">{searchActive ? "Search results" : showAll && !activeCategoryId ? "The full collection" : "A few places to begin"}</span><h2>{searchActive ? "Topics for your search" : showAll && !activeCategoryId ? "All hotel topics" : "Featured topics"}</h2></div>
          {!searchActive && !showAll && <span className="vt-curation-note">Curated sample, not a popularity ranking</span>}
          {(searchActive || showAll) && <button className="vt-text-action" onClick={resetBrowse} type="button">Reset view <span aria-hidden="true">↺</span></button>}
        </div>
        {searchActive || (showAll && !activeCategoryId) ? <TopicCards topics={filteredTopics} selectedId={selectedTopic?.topic_id ?? ""} onSelect={setSelectedTopic} /> :
          <TopicCards topics={featuredTopics} selectedId={selectedTopic?.topic_id ?? ""} onSelect={setSelectedTopic} />}

        <section className={`vt-category-gallery ${activeCategoryId ? "is-filtered" : ""}`} aria-label="Browse topic categories">
          {!activeCategoryId ? <>
            <div className="vt-gallery-heading"><div><span className="vt-section-eyebrow">Follow the thread</span><h2>Browse by category</h2><p>Find the lens that fits the story you have in mind.</p></div></div>
            <div className="vt-category-tiles">
              {hotelCategories.map((category, index) => <button type="button" key={category.category_id} className={`vt-category-tile vt-category-tile-${index % 5}`} onClick={() => chooseCategory(category)}>
                <span className="vt-category-tile-image"><DiscoveryImage src={imageFor(category.topics[0])} alt="" /></span>
                <span className="vt-category-tile-copy"><span>{category.proposedLabel}</span><span className="vt-tile-arrow" aria-hidden="true">↗</span></span>
              </button>)}
            </div>
            <div className="vt-all-topics-row"><span>Looking for a specific angle?</span><button type="button" onClick={() => { resetBrowse(); setShowAll(true); window.scrollTo({ top: 0, behavior: "auto" }); }}>Explore all hotel topics <span aria-hidden="true">→</span></button></div>
          </> : <div className="vt-category-results" ref={categoryRef} tabIndex={-1}>
            <div className="vt-section-heading">
              <div><span className="vt-section-eyebrow">Browsing category</span><h2>{activeCategory?.proposedLabel}</h2></div>
              <button type="button" className="vt-text-action" onClick={resetBrowse}>Back to categories <span aria-hidden="true">←</span></button>
            </div>
            <TopicCards topics={findTopics(query, "Hotels", activeCategoryId)} selectedId={selectedTopic?.topic_id ?? ""} onSelect={setSelectedTopic} />
          </div>}
        </section>
      </section>}

      {selectedTopic && <section className="vt-selection" ref={selectionRef} tabIndex={-1} aria-live="polite" aria-label="Selected topic research preview">
        <div className="vt-selection-mark" aria-hidden="true"><ArrowIcon /></div>
        <div className="vt-selection-copy"><span className="vt-section-eyebrow">Your story angle</span><h2>{selectedTopic.topic_name}</h2><p>Next: explore hotel research for this topic. Hotel matching is not connected in this preview.</p>
          <details><summary>View source details</summary><dl><div><dt>Source category</dt><dd>{selectedTopic.category_name}</dd></div><div><dt>Display category</dt><dd>{categories.find((category) => category.category_id === selectedTopic.category_id)?.proposedLabel}</dd></div><div><dt>Topic ID</dt><dd>{selectedTopic.topic_id}</dd></div><div><dt>Category ID</dt><dd>{selectedTopic.category_id}</dd></div></dl></details>
        </div><button type="button" className="vt-dismiss" onClick={() => {
          const id = selectedTopic.topic_id;
          setSelectedTopic(null);
          requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(`[data-topic-id="${id}"]`)?.focus());
        }} aria-label="Dismiss selected topic">×</button>
      </section>}
    </main>
    <footer className="vt-footer"><span>Curacity · Find the story in the stay.</span><span>Illustrative imagery · No hotel matches shown</span></footer>
  </div>;
}
