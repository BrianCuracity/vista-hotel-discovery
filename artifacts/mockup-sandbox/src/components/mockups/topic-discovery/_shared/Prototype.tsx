import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Header } from "./Extracted";
import { categories, categoryFor, findTopics, type Domain, type SourceTopic } from "./taxonomy";

export function useTopics() {
  const [domain, setDomainValue] = useState<Domain>("Hotels");
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [selected, setSelected] = useState<SourceTopic | null>(null);
  const reset = () => { setQuery(""); setCategoryId(""); setSelected(null); };
  const setDomain = (next: Domain) => { reset(); setDomainValue(next); };
  const chooseCategory = (id: string) => { setCategoryId(id); setQuery(""); setSelected(null); };
  const results = findTopics(query, domain, categoryId);
  const domainCategories = categories.filter((category) => category.domain === domain);
  return { domain, setDomain, query, setQuery, categoryId, chooseCategory, selected, setSelected, reset, results, domainCategories,
    total: domainCategories.reduce((sum, category) => sum + category.topics.length, 0) };
}
export type TopicState = ReturnType<typeof useTopics>;

export function PrototypeFrame({ children, state }: { children: ReactNode; state: TopicState }) {
  const [notice, setNotice] = useState("");
  return <div className="topic-discovery-group"><div className="hd-app"
    onClickCapture={(event) => {
      if (event.target instanceof Element && event.target.closest("a.hd-original")) {
        event.preventDefault(); setNotice("Original experience navigation is not connected in this isolated design preview.");
      }
    }}
    onKeyDown={(event) => { if (event.key === "Escape") state.reset(); }}>
    <Header savedCount={0} navigate={(path) => {
      if (path === "/") { state.reset(); setNotice("Back at topic discovery in this design preview."); }
      else setNotice(`Navigation to ${path} is not connected in this isolated design preview.`);
    }} />
    {notice && <div className="hd-shell hd-storage-alert" role="status">{notice}</div>}
    {children}
    <footer className="hd-shell td-footer">
      <p>Design preview · production taxonomy, no hotel-results connection. Counts grow with source records; no fixed tile limit.</p>
      <NamingComparison />
    </footer>
  </div></div>;
}

export function SearchTopics({ state }: { state: TopicState }) {
  const id = useId();
  return <form className="td-search" role="search" onSubmit={(event) => {
    event.preventDefault();
    document.querySelector<HTMLElement>(".td-topic")?.focus();
  }}>
    <label htmlFor={id}>Search topics and categories</label>
    <div><input id={id} type="search" placeholder="Try ocean-view, family, or dining" value={state.query}
      onChange={(event) => { state.chooseCategory(""); state.setQuery(event.target.value); }} />
      <button type="submit">Search</button>
      <button type="button" onClick={state.reset}>Reset</button></div>
  </form>;
}

export function DomainControl({ state }: { state: TopicState }) {
  const id = useId();
  return <div className="td-domain"><label htmlFor={id}>Taxonomy domain</label>
    <select id={id} value={state.domain} onChange={(event) => state.setDomain(event.target.value as Domain)}>
      <option value="Hotels">Hotels</option><option value="Cruises">Cruises · taxonomy review</option>
    </select><small>Prototype switch · not a production feature</small></div>;
}

export function TopicButton({ topic, state }: { topic: SourceTopic; state: TopicState }) {
  const category = categoryFor(topic);
  return <button type="button" className="td-topic" data-topic-id={topic.topic_id} data-category-id={topic.category_id}
    aria-pressed={state.selected?.topic_id === topic.topic_id} onClick={() => state.setSelected(topic)}>
    <span><strong>{topic.topic_name}</strong><small>{category.proposedLabel}</small></span><span aria-hidden="true">↗</span>
  </button>;
}

export function SelectionPreview({ state }: { state: TopicState }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { if (state.selected) ref.current?.focus(); }, [state.selected]);
  if (!state.selected) return null;
  const topic = state.selected, category = categoryFor(topic);
  return <section className="td-selection" ref={ref} tabIndex={-1} aria-label="Selected topic preview" role="status">
    <p className="hd-eyebrow">Selected topic · design preview</p><h2>{topic.topic_name}</h2>
    <p>{category.proposedLabel} · {category.domain}</p>
    <p>Next step: explore eligible {category.domain === "Hotels" ? "hotels" : "cruises"}. This prototype is not connected to production matching; no availability or results are claimed.</p>
    <details><summary>Inspect source identity</summary><dl>
      <dt>Topic ID</dt><dd>{topic.topic_id}</dd><dt>Original category</dt><dd>{topic.category_name}</dd>
      <dt>Category ID</dt><dd>{topic.category_id}</dd>
    </dl></details>
    <button type="button" onClick={() => {
      state.setSelected(null);
      requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-topic-id="${topic.topic_id}"]`)?.focus());
    }}>Back to topics</button>
  </section>;
}

export function EmptyResults({ state }: { state: TopicState }) {
  return <div className="td-empty" role="status"><h2>No matching topics.</h2><p>Try another phrase or reset to browse all {state.total} {state.domain.toLowerCase()} topics.</p>
    <button onClick={state.reset}>Reset search and category</button></div>;
}

export function NamingComparison() {
  return <details className="td-naming"><summary>Review category naming proposals · {categories.length} source categories</summary>
    <p>Display-label candidates only, not approved taxonomy changes. Exact source labels, UUIDs and relationships are retained.</p>
    <div className="td-naming-grid">{categories.map((category) => <article key={category.category_id}>
      <dl><dt>Source name</dt><dd>{category.category_name}</dd><dt>Proposed label</dt><dd>{category.proposedLabel}</dd>
        <dt>Domain / topics</dt><dd>{category.domain} · {category.topics.length}</dd>
        <dt>Representative source topics</dt><dd>{category.topics.slice(0, 3).map((topic) => topic.topic_name).join(" · ")}</dd>
        <dt>Original category ID</dt><dd>{category.category_id}</dd>
      </dl></article>)}</div></details>;
}
