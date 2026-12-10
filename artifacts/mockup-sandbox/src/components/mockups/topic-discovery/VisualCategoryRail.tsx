import { useMemo, useState } from "react";
import { Header, DiscoveryImage } from "./_shared/Extracted";
import {
  categories,
  findTopics,
  sourceTopics,
  type Category,
  type SourceTopic,
} from "./_shared/taxonomy";
import {
  searchHotels,
} from "../content-layouts/_shared/search";
import type { SearchResult } from "../content-layouts/_shared/search";
import diningImage from "./_shared/assets/dining.jpg";
import architectureImage from "./_shared/assets/architecture.jpg";
import adventureImage from "./_shared/assets/adventure.jpg";
import cultureImage from "./_shared/assets/culture.jpg";
import sustainabilityImage from "./_shared/assets/sustainability.jpg";
import wellnessImage from "./_shared/assets/wellness-pool.jpg";
import beachImage from "./_shared/assets/visual-beach.jpg";
import rooftopImage from "./_shared/assets/visual-rooftop.jpg";
import "./_group.css";
import "./VisualCategoryRail.css";

const hotelCategories = categories.filter((category) => category.domain === "Hotels");

// This explicit crosswalk is for the fictional preview inventory only. Source
// taxonomy UUIDs never become claims about production hotel associations.
const previewTopicBySourceId: Record<string, string> = {
  "6971c902-09ec-48d4-8599-0e2e7aa1abd1": "fine-dining",
  "40fa0744-2b28-4d18-a0ba-7a08bda461f1": "wellness",
  "9d2a2264-29ff-4d53-aeb9-c15d3ad09f90": "architecture",
  "33d06985-bd34-44f9-8d88-769748bb6376": "",
  "6a2732ab-da69-4521-903e-3379e8d37c8d": "sustainability",
  "702320cd-8243-47ef-84c0-a69b6fba2af9": "",
  "9063b916-6104-4381-a20c-42069ab7c205": "",
  "603f8fcc-8107-4447-877c-ead98fccb40a": "adventure",
  "ca021dbc-3155-4120-b9d8-317080dc637b": "arts-culture",
};

const featuredSourceIds = [
  "6971c902-09ec-48d4-8599-0e2e7aa1abd1",
  "40fa0744-2b28-4d18-a0ba-7a08bda461f1",
  "9d2a2264-29ff-4d53-aeb9-c15d3ad09f90",
  "33d06985-bd34-44f9-8d88-769748bb6376",
  "6a2732ab-da69-4521-903e-3379e8d37c8d",
  "702320cd-8243-47ef-84c0-a69b6fba2af9",
  "9063b916-6104-4381-a20c-42069ab7c205",
  "603f8fcc-8107-4447-877c-ead98fccb40a",
  "ca021dbc-3155-4120-b9d8-317080dc637b",
];

const featuredTopics = featuredSourceIds.map((topicId) => {
  const topic = sourceTopics.find((record) => record.topic_id === topicId);
  if (!topic) throw new Error(`Missing featured taxonomy topic ${topicId}`);
  return topic;
}).filter(hasPreviewHotel);

function previewTopicId(topic: SourceTopic): string | undefined {
  return previewTopicBySourceId[topic.topic_id] || undefined;
}

// Only show topics with an explicit matching hotel in the local design data.
// Production eligibility still requires verified live topic-to-hotel links.
function hasPreviewHotel(topic: SourceTopic): boolean {
  const id = previewTopicId(topic);
  return Boolean(id && searchHotels({ topic: id }).length);
}

const visibleHotelCategories = hotelCategories.filter((category) =>
  category.topics.some(hasPreviewHotel),
);

function imageFor(topic: SourceTopic, matches: SearchResult[]): string {
  if (matches[0]) return matches[0].association.featuredImage;
  const text = `${topic.topic_name} ${topic.category_name}`.toLowerCase();
  if (/dining|drink|bar|nightlife|culinary|restaurant/.test(text)) return diningImage;
  if (/wellness|spa|retreat|pool|fitness/.test(text)) return wellnessImage;
  if (/adventure|activity|outdoor|sport|hiking|excursion/.test(text)) return adventureImage;
  if (/sustain|eco|green|nature/.test(text)) return sustainabilityImage;
  if (/culture|historic|heritage|art|local|neighborhood/.test(text)) return cultureImage;
  if (/beach|ocean|marina|coast/.test(text)) return beachImage;
  if (/rooftop|skyline|design|architecture|hotel & accommodation|room|suite/.test(text)) return rooftopImage;
  return architectureImage;
}

function ArrowIcon({ back = false }: { back?: boolean }) {
  return <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
    {back
      ? <path d="M16 10H5m4 4-4-4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      : <path d="M4 10h11m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />}
  </svg>;
}

function SearchIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
    <circle cx="10.8" cy="10.8" r="6.6" stroke="currentColor" strokeWidth="1.6" />
    <path d="m16 16 4.2 4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>;
}

function TopicCard({
  topic,
  onChoose,
}: {
  topic: SourceTopic;
  onChoose: (topic: SourceTopic) => void;
}) {
  return <button
    className="vcr-topic-card"
    type="button"
    data-topic-id={topic.topic_id}
    onClick={() => onChoose(topic)}
  >
    <DiscoveryImage
      src={imageFor(topic, searchHotels({ topic: previewTopicId(topic) }))}
      alt={`Illustrative image for ${topic.topic_name}`}
      className="vcr-topic-image"
    />
    <span className="vcr-topic-photo-shade" aria-hidden="true" />
    <span className="vcr-topic-name">{topic.topic_name}</span>
    <span className="vcr-topic-action" aria-hidden="true"><ArrowIcon /></span>
  </button>;
}

function HotelCard({ result }: { result: SearchResult }) {
  return <article className="vcr-hotel-card">
    <div className="vcr-hotel-image">
      <DiscoveryImage
        src={result.association.featuredImage || result.hotel.primaryImage}
        alt="Illustrative hotel experience photography"
        className="vcr-hotel-photo"
      />
    </div>
    <div className="vcr-hotel-body">
      <h3>{result.hotel.name}</h3>
      <p className="vcr-hotel-location">
        {result.hotel.city}, {result.hotel.region}
      </p>
      <p className="vcr-hotel-fact">{result.association.differentiatingFact}</p>
      <span className="vcr-demo-label">Illustrative concept · not a verified property claim</span>
    </div>
  </article>;
}

function TopicHotelResults({
  topic,
  onBack,
}: {
  topic: SourceTopic;
  onBack: () => void;
}) {
  const demoId = previewTopicId(topic);
  const matches = demoId ? searchHotels({ topic: demoId }) : [];
  const [query, setQuery] = useState("");
  const queryLower = query.trim().toLocaleLowerCase();
  const visibleMatches = matches.filter(({ hotel }) =>
    !queryLower || `${hotel.name} ${hotel.city} ${hotel.region} ${hotel.country}`.toLocaleLowerCase().includes(queryLower),
  );
  return <section className="vcr-hotels-page" aria-label={`Hotels for ${topic.topic_name}`}>
    <button className="vcr-back" type="button" onClick={onBack}><ArrowIcon back /> All hotel topics</button>
    <header className="vcr-hotels-heading">
      <div>
        <span className="vcr-eyebrow">Explore hotels by topic</span>
        <h1>{topic.topic_name}</h1>
        <p>Find hotels connected to this story angle.</p>
      </div>
    </header>
    <div className="vcr-results-meta">
      <span className="vcr-results-heading">{matches.length ? "Hotels for this topic" : "No matching hotels"}</span>
      <label className="vcr-hotel-search">
        <SearchIcon />
        <span className="vcr-screen-reader">Filter hotels</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Filter by hotel or place"
          aria-label="Filter hotels"
        />
      </label>
    </div>
    {matches.length ? <>
      <div className="vcr-hotel-grid">
        {visibleMatches.map((result) => <HotelCard key={result.hotel.id} result={result} />)}
      </div>
      <p className="vcr-preview-disclosure">
        Illustrative hotel concepts in this design preview; live hotel matches are not connected.
      </p>
      {!visibleMatches.length && <div className="vcr-empty" role="status">
        <h2>No hotels match that search.</h2>
        <p>Clear the filter to see the hotels shown for this topic.</p>
        <button type="button" onClick={() => setQuery("")}>Clear hotel filter</button>
      </div>}
    </> : <div className="vcr-empty" role="status">
      <span className="vcr-empty-mark" aria-hidden="true">↗</span>
      <h2>No hotels linked to this topic yet</h2>
      <p>Only topics with linked hotels appear in discovery.</p>
    </div>}
  </section>;
}

function CategoryRail({
  activeId,
  onChoose,
  onReset,
}: {
  activeId: string;
  onChoose: (category: Category) => void;
  onReset: () => void;
}) {
  return <aside className="vcr-rail" aria-label="Filter topics by category">
    <h2>Explore by category</h2>
    <button
      type="button"
      onClick={onReset}
      className={`vcr-category-button ${!activeId ? "is-active" : ""}`}
      aria-pressed={!activeId}
    >All topics</button>
    {visibleHotelCategories.map((category) => <button
      type="button"
      key={category.category_id}
      onClick={() => onChoose(category)}
      className={`vcr-category-button ${activeId === category.category_id ? "is-active" : ""}`}
      aria-pressed={activeId === category.category_id}
    >
      <span>{category.proposedLabel}</span>
    </button>)}
  </aside>;
}

export function VisualCategoryRail() {
  const [query, setQuery] = useState("");
  const [activeCategoryId, setActiveCategoryId] = useState("");
  const [selectedTopic, setSelectedTopic] = useState<SourceTopic | null>(null);
  const [notice, setNotice] = useState("");
  const visibleTopics = useMemo(
    () => findTopics(query, "Hotels", activeCategoryId).filter(hasPreviewHotel),
    [query, activeCategoryId],
  );
  const defaultTopics = useMemo(
    () => featuredTopics.map((topic) => topic),
    [],
  );
  const displayedTopics = query.trim() || activeCategoryId ? visibleTopics : defaultTopics;

  const chooseCategory = (category: Category) => {
    setSelectedTopic(null);
    setActiveCategoryId(category.category_id);
  };
  const resetTopics = () => {
    setSelectedTopic(null);
    setActiveCategoryId("");
    setQuery("");
  };

  return <div className="topic-discovery-group vcr-root">
    <div className="hd-app">
      <Header
        savedCount={0}
        navigate={(path) => {
          if (path === "/") resetTopics();
          setNotice(path === "/" ? "Returned to topic discovery preview." : "This navigation is a design preview.");
        }}
      />
      {notice && <p className="vcr-screen-reader" role="status">{notice}</p>}
      {selectedTopic ? <TopicHotelResults
        key={selectedTopic.topic_id}
        topic={selectedTopic}
        onBack={() => setSelectedTopic(null)}
      /> : <main className="vcr-shell">
        <div className="vcr-intro">
          <p className="vcr-eyebrow">CURACITY VISTA · HOTEL TOPICS</p>
          <h1>Find your next <span>hotel story.</span></h1>
          <p>Choose the detail, place, or feeling you want to write about.</p>
        </div>
        <label className="vcr-search">
          <SearchIcon />
          <span className="vcr-screen-reader">Search hotel topics</span>
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveCategoryId("");
            }}
            placeholder="Search hotel topics, experiences, or categories"
          />
          {!!query && <button type="button" onClick={() => setQuery("")}>Clear</button>}
        </label>
        <div className="vcr-collection">
          <CategoryRail
            activeId={activeCategoryId}
            onChoose={chooseCategory}
            onReset={resetTopics}
          />
          <section className="vcr-topic-collection" aria-label="Hotel topic choices">
            <div className="vcr-grid-heading">
              <div>
                <span className="vcr-eyebrow">
                  {activeCategoryId
                    ? categories.find((item) => item.category_id === activeCategoryId)?.proposedLabel
                    : query.trim() ? "SEARCH RESULTS" : "A FEW PLACES TO BEGIN"}
                </span>
                <h2>
                  {activeCategoryId
                    ? "Explore this angle"
                    : query.trim() ? "Topics for your search" : "Featured topics"}
                </h2>
              </div>
              {!activeCategoryId && !query.trim() && <span className="vcr-featured-note">Explore by detail</span>}
              {(activeCategoryId || query.trim()) && <button className="vcr-reset" type="button" onClick={resetTopics}>Reset</button>}
            </div>
            <div className="vcr-topic-grid">
              {displayedTopics.length
                ? displayedTopics.map((topic) => <TopicCard key={topic.topic_id} topic={topic} onChoose={setSelectedTopic} />)
                : <div className="vcr-empty" role="status">
                  <h2>No matching hotel topics</h2>
                  <p>Only topics with linked hotels appear. Try another category or search.</p>
                  <button type="button" onClick={resetTopics}>Explore all topics with hotels</button>
                </div>}
            </div>
            <p className="vcr-preview-disclosure">
              Live hotel matches will determine which topics appear.
            </p>
          </section>
        </div>
      </main>}
      <footer className="vcr-footer">Curacity · Find the story in the stay.</footer>
    </div>
  </div>;
}

export default VisualCategoryRail;
