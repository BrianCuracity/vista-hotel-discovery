import { useMemo, useState } from "react";
import "./_group.css";
import "./editorial-discovery.css";
import { DiscoveryImage } from "./_shared/Extracted";
import architectureImage from "./_shared/assets/architecture.jpg";
import diningImage from "./_shared/assets/dining.jpg";
import wellnessImage from "./_shared/assets/wellness-pool.jpg";
import {
  DomainControl,
  EmptyResults,
  PrototypeFrame,
  SearchTopics,
  SelectionPreview,
  TopicButton,
  useTopics,
} from "./_shared/Prototype";

/** Editorial discovery treats exact source topics as story prompts, not hotel results. */
export function EditorialDiscovery() {
  const state = useTopics();
  const [showAll, setShowAll] = useState(false);
  const activeCategory = state.domainCategories.find((category) => category.category_id === state.categoryId);
  const editorialEntries = useMemo(() => {
    if (state.domain !== "Hotels") return [];
    const choices = [
      { category: "Hotel Styles", topic: "Boutique Hotels", prompt: "A stay with its own point of view.", image: architectureImage, alt: "Illustrative architectural detail" },
      { category: "Dining, Bars & Nightlife", topic: "Hotels with Chef-Led Experiences", prompt: "When the table becomes the destination.", image: diningImage, alt: "Illustrative dining setting" },
      { category: "Wellness & Retreats", topic: "Spa Hotels & Resorts", prompt: "A story shaped by the pause.", image: wellnessImage, alt: "Illustrative spa pool" },
    ];
    return choices.flatMap((choice) => {
      const category = state.domainCategories.find((item) => item.proposedLabel === choice.category);
      const topic = category?.topics.find((item) => item.topic_name === choice.topic);
      return category && topic ? [{ ...choice, category, topic }] : [];
    });
  }, [state.domain, state.domainCategories]);
  const categoryCounts = useMemo(
    () => new Map(state.domainCategories.map((category) => [category.category_id, category.topics.length])),
    [state.domainCategories],
  );
  const showingCategory = Boolean(state.categoryId) && !state.query;
  const showingEditorial = state.domain === "Hotels" && !state.query && !state.categoryId && !showAll;
  const visibleTopics = state.query || state.categoryId || showAll ? state.results :
    state.domain === "Cruises" ? state.domainCategories.flatMap((category) => category.topics.slice(0, 1)) : [];

  const selectCategory = (id: string) => {
    setShowAll(false);
    state.chooseCategory(id);
  };
  const showEveryTopic = () => {
    setShowAll(true);
    state.reset();
  };

  return (
    <div className="topic-discovery-editorial">
    <PrototypeFrame state={state}>
      <main className="ed-main">
        <div className="ed-domain-row">
          <p className="ed-kicker">VISTA / Hotel story discovery</p>
          <DomainControl state={state} />
        </div>

        <section className="ed-intro" aria-labelledby="ed-title">
          <div>
            <p className="ed-kicker">Find the detail. Find the story.</p>
            <h1 id="ed-title">Start with a hotel<br />story <em>worth telling.</em></h1>
          </div>
          <div className="ed-intro-copy">
            <p>Choose an exact source topic before exploring eligible hotels. Begin with an editorial lens, or go straight to the full taxonomy.</p>
          </div>
        </section>

        <div className="ed-explore">
          <nav className="ed-rail" aria-label="Browse topic categories">
            <div className="ed-rail-head">
              <h2>Browse by theme</h2>
              <span>{state.domainCategories.length} categories</span>
            </div>
            <button type="button" className="ed-all-button" aria-current={showAll && !state.query ? "true" : undefined}
              onClick={showEveryTopic}>
              <span>All {state.domain.toLowerCase()} topics</span><span>{state.total}</span>
            </button>
            <div className="ed-category-list">
              {state.domainCategories.map((category) => (
                <button type="button" key={category.category_id} className="ed-category-button"
                  aria-current={state.categoryId === category.category_id && !state.query ? "true" : undefined}
                  onClick={() => selectCategory(category.category_id)}>
                  <span>{category.proposedLabel}</span><span>{categoryCounts.get(category.category_id)}</span>
                </button>
              ))}
            </div>
          </nav>

          <section className="ed-content" aria-label={`${state.domain} topic choices`}>
            <div className="ed-section-heading">
              <div>
                <p className="ed-caption">{showingCategory ? "A story territory" : showingEditorial ? "Editorial entry points" : "A field of possibilities"}</p>
                <h2>{showingCategory ? activeCategory?.proposedLabel : showingEditorial ? "Three ways into a story" : "Choose your starting point"}</h2>
              </div>
              <p>{showingCategory ? `${activeCategory?.topics.length ?? 0} exact source topics` : showingEditorial ? "Prototype selections · exact source labels" : `${state.total} exact source topics`}</p>
            </div>
            {showingEditorial &&
              <p className="ed-prototype-note">Prototype choices only — not popularity, coverage, publisher fit, or production rankings. Images are illustrative, not property coverage.</p>}

            <SearchTopics state={state} />
            {state.selected ? <SelectionPreview state={state} /> : showingEditorial ? (
              <div className="ed-editorial-grid ed-transition">
                {editorialEntries.map((entry) => (
                  <article className="ed-editorial-card" key={entry.topic.topic_id}>
                    <DiscoveryImage className="ed-editorial-image" src={entry.image} alt={entry.alt} />
                    <div className="ed-editorial-body">
                      <p className="ed-editorial-category">{entry.category.proposedLabel}</p>
                      <h3>{entry.prompt}</h3>
                      <TopicButton topic={entry.topic} state={state} />
                    </div>
                  </article>
                ))}
              </div>
            ) : visibleTopics.length ? (
              <>
                <div className="ed-topic-grid ed-transition" key={`${state.domain}-${state.categoryId}-${state.query}-${showAll}`}>
                  {visibleTopics.map((topic) => <TopicButton key={topic.topic_id} topic={topic} state={state} />)}
                </div>
                <p className="ed-count-line" aria-live="polite">
                  {state.query ? `${visibleTopics.length} matches across ${state.domain.toLowerCase()} categories` :
                    showAll || state.categoryId ? `${visibleTopics.length} source topics · exact labels preserved` :
                      "A small set of prototype choices · browse every source topic"}
                </p>
              </>
            ) : <EmptyResults state={state} />}
          </section>
        </div>
      </main>
    </PrototypeFrame>
    </div>
  );
}
