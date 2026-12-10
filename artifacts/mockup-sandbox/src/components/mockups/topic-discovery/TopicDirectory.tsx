import { useMemo } from "react";
import "./_group.css";
import "./topic-directory.css";
import {
  DomainControl,
  EmptyResults,
  PrototypeFrame,
  SearchTopics,
  SelectionPreview,
  TopicButton,
  useTopics,
} from "./_shared/Prototype";
import { categoryFor } from "./_shared/taxonomy";

/** Search-first, category-aware topic directory for writers who know their angle. */
export function TopicDirectory() {
  const state = useTopics();
  const visibleCategories = state.domainCategories;
  const groupedResults = useMemo(
    () => visibleCategories
      .map((category) => ({
        category,
        topics: state.results.filter((topic) => topic.category_id === category.category_id),
      }))
      .filter((group) => group.topics.length > 0),
    [visibleCategories, state.results],
  );

  return (
    <PrototypeFrame state={state}>
      <main className="hd-shell td-directory">
        <div className="td-directory-topline">
          <button className="td-dir-back" type="button" onClick={state.reset}>
            <span aria-hidden="true">←</span> Back to discovery
          </button>
          <DomainControl state={state} />
        </div>

        <header className="td-dir-intro">
          <p className="hd-eyebrow">Curacity VISTA · Topic directory</p>
          <h1>Start with your angle.</h1>
          <p>Search the hotel taxonomy, or move through its categories. Choose one exact topic before exploring eligible hotels.</p>
        </header>

        <div className="td-dir-search-panel">
          <span className="td-dir-search-mark" aria-hidden="true">⌕</span>
          <SearchTopics state={state} />
          <p className="td-dir-search-note">Search topic names and category names · {state.total} source topics</p>
        </div>

        <div className="td-dir-workspace">
          <aside className="td-dir-rail" aria-label="Topic categories">
            <div className="td-dir-rail-head">
              <div><p className="td-dir-kicker">Browse by category</p><span>Keep the bigger lens in view.</span></div>
              <span className="td-dir-category-count">{visibleCategories.length}</span>
            </div>
            <nav className="td-dir-category-nav" aria-label={`${state.domain} topic categories`}>
              <button
                type="button"
                className={`td-dir-category ${state.categoryId === "" ? "is-active" : ""}`}
                aria-current={state.categoryId === "" ? "page" : undefined}
                onClick={() => state.chooseCategory("")}
              >
                <span className="td-dir-cat-label">All {state.domain.toLowerCase()} topics</span>
                <span className="td-dir-cat-count">{state.total}</span>
              </button>
              {visibleCategories.map((category) => (
                <button
                  type="button"
                  key={category.category_id}
                  className={`td-dir-category ${state.categoryId === category.category_id ? "is-active" : ""}`}
                  aria-current={state.categoryId === category.category_id ? "page" : undefined}
                  onClick={() => state.chooseCategory(category.category_id)}
                >
                  <span className="td-dir-cat-label">{category.proposedLabel}</span>
                  <span className="td-dir-cat-count">{category.topics.length}</span>
                </button>
              ))}
            </nav>
            {(state.query || state.categoryId) && (
              <button type="button" className="td-dir-clear" onClick={state.reset}>Clear search &amp; category</button>
            )}
          </aside>

          <section className="td-dir-results" aria-label="Matching topics" aria-live="polite">
            <div className="td-dir-results-head">
              <div>
                <p className="td-dir-kicker">{state.categoryId ? "Focused category" : "Complete directory"}</p>
                <h2>{state.categoryId
                  ? visibleCategories.find((category) => category.category_id === state.categoryId)?.proposedLabel
                  : "Every source topic"}</h2>
              </div>
              <p className="td-dir-result-count"><strong>{state.results.length}</strong> {state.results.length === 1 ? "topic" : "topics"}</p>
            </div>

            {state.selected && <SelectionPreview state={state} />}

            {state.results.length === 0 ? (
              <EmptyResults state={state} />
            ) : (
              <div className="td-dir-groups">
                {groupedResults.map(({ category, topics }) => (
                  <section className="td-dir-group" key={category.category_id} aria-labelledby={`td-dir-${category.category_id}`}>
                    <div className="td-dir-group-heading">
                      <div><h3 id={`td-dir-${category.category_id}`}>{category.proposedLabel}</h3><p>{category.category_name}</p></div>
                      <span>{topics.length} {topics.length === 1 ? "topic" : "topics"}</span>
                    </div>
                    <div className="td-dir-topic-list">
                      {topics.map((topic) => {
                        const topicCategory = categoryFor(topic);
                        return (
                          <div className="td-dir-topic-row" key={topic.topic_id}>
                            <TopicButton topic={topic} state={state} />
                            <span className="td-dir-row-context">{topicCategory.proposedLabel}</span>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </PrototypeFrame>
  );
}
