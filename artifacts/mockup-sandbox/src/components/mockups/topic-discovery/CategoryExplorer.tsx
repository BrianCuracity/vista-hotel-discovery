import { useState } from "react";
import "./_group.css";
import "./category-explorer.css";
import { findTopics } from "./_shared/taxonomy";
import {
  DomainControl,
  EmptyResults,
  PrototypeFrame,
  SearchTopics,
  SelectionPreview,
  TopicButton,
  useTopics,
} from "./_shared/Prototype";

type BrowseMode = "overview" | "category" | "all";

export function CategoryExplorer() {
  const state = useTopics();
  const [mode, setMode] = useState<BrowseMode>("overview");
  const categories = state.domainCategories;
  const globalResults = findTopics(state.query, state.domain);
  const showingSearch = state.query.trim().length > 0;
  const displayMode = mode === "category" && !state.categoryId ? "overview" : mode;
  const visibleTopics = state.results;
  const selectedCategory = categories.find((category) => category.category_id === state.categoryId);

  const resetBrowse = () => {
    state.reset();
    setMode("overview");
  };
  const openCategory = (categoryId: string) => {
    state.chooseCategory(categoryId);
    setMode("category");
  };
  const openAllTopics = () => {
    state.reset();
    setMode("all");
  };

  return (
    <PrototypeFrame state={state}>
      <main className="hd-shell ce-page">
        <div className="ce-topline">
          <button className="ce-back" type="button" onClick={resetBrowse}>
            <span aria-hidden="true">←</span> Back to discovery
          </button>
          <DomainControl state={state} />
        </div>

        <section className="ce-intro" aria-labelledby="ce-title">
          <div className="ce-intro-copy">
            <p className="hd-eyebrow">CURACITY VISTA · HOTEL TOPICS</p>
            <h1 id="ce-title">Find the detail<br className="ce-title-break" /> worth writing about.</h1>
            <p>Start with a precise editorial lens. Browse the topic families, then open the ones that spark a story.</p>
          </div>
          <div className="ce-topic-total" aria-live="polite">
            <span className="ce-total-number">{state.total}</span>
            <span>{state.domain.toLowerCase()} topics<br />across {categories.length} categories</span>
          </div>
        </section>

        <section className="ce-discovery" aria-label="Explore source topics">
          <div className="ce-browse-head">
            <div>
              <p className="ce-kicker">{showingSearch ? "SEARCH THE WHOLE TAXONOMY" : displayMode === "overview" ? "A GOOD PLACE TO BEGIN" : "YOUR TOPIC MAP"}</p>
              <h2>{showingSearch ? "Matching topics" : displayMode === "overview" ? "Choose a category" : displayMode === "all" ? "All topics" : selectedCategory?.proposedLabel}</h2>
              <p className="ce-browse-description">
                {showingSearch
                  ? `Searching every ${state.domain.toLowerCase()} category, including source and proposed category names.`
                  : displayMode === "overview"
                    ? "Each category opens into its exact source topics. No hotel results until you choose a topic."
                    : displayMode === "all"
                      ? "Every source topic, kept in its original category."
                      : "Choose the exact source topic that gives your story its point of view."}
              </p>
            </div>
            {!showingSearch && displayMode !== "overview" && (
              <button className="ce-text-action" type="button" onClick={resetBrowse}>
                <span aria-hidden="true">←</span> All categories
              </button>
            )}
          </div>

          <div className="ce-controls">
            <SearchTopics state={state} />
            <button className="ce-all-link" type="button" onClick={openAllTopics} aria-current={displayMode === "all" && !showingSearch ? "page" : undefined}>
              Browse all {state.total} topics <span aria-hidden="true">↗</span>
            </button>
          </div>

          {showingSearch ? (
            globalResults.length > 0 ? (
              <div className="ce-topic-list" aria-label={`${globalResults.length} matching topics`}>
                {globalResults.map((topic) => <TopicButton key={topic.topic_id} topic={topic} state={state} />)}
              </div>
            ) : <EmptyResults state={state} />
          ) : displayMode === "overview" ? (
            <nav className="ce-category-grid" aria-label={`${state.domain} topic categories`}>
              {categories.map((category, index) => (
                <button className="ce-category" key={category.category_id} type="button" onClick={() => openCategory(category.category_id)}>
                  <span className="ce-category-index">{String(index + 1).padStart(2, "0")}</span>
                  <span className="ce-category-main">
                    <span className="ce-category-title">{category.proposedLabel}</span>
                    <span className="ce-category-source">{category.category_name}</span>
                    <span className="ce-examples">{category.topics.slice(0, 3).map((topic) => topic.topic_name).join("  ·  ")}</span>
                  </span>
                  <span className="ce-category-count">
                    <strong>{category.topics.length}</strong>
                    <small>{category.topics.length === 1 ? "topic" : "topics"}</small>
                  </span>
                  <span className="ce-chevron" aria-hidden="true">↗</span>
                </button>
              ))}
            </nav>
          ) : displayMode === "all" ? (
            <div className="ce-all-categories">
              {categories.map((category) => (
                <section className="ce-all-group" key={category.category_id} aria-labelledby={`ce-all-${category.category_id}`}>
                  <header>
                    <div><p>{category.category_name}</p><h3 id={`ce-all-${category.category_id}`}>{category.proposedLabel}</h3></div>
                    <span>{category.topics.length} {category.topics.length === 1 ? "topic" : "topics"}</span>
                  </header>
                  <div className="ce-topic-list">
                    {category.topics.map((topic) => <TopicButton key={topic.topic_id} topic={topic} state={state} />)}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="ce-category-detail">
              {selectedCategory && (
                <div className="ce-detail-note">
                  <span className="ce-detail-mark" aria-hidden="true" />
                  <p><strong>{selectedCategory.topics.length} source topics</strong> in this category. Category naming shown for discovery only; source records remain unchanged.</p>
                </div>
              )}
              {visibleTopics.length > 0 ? (
                <div className="ce-topic-list">
                  {visibleTopics.map((topic) => <TopicButton key={topic.topic_id} topic={topic} state={state} />)}
                </div>
              ) : <EmptyResults state={state} />}
            </div>
          )}
        </section>
        <SelectionPreview state={state} />
      </main>
    </PrototypeFrame>
  );
}
