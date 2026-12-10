import { useState } from "react";
import "./_group.css";
import { CollectionPage } from "./_shared/CollectionPage";
import { Header } from "./_shared/Extracted";
import { illustrativeNotice, topics } from "./_shared/demoCatalog";

/** Exact extracted topic markup, header, catalog and styles; routing stays local. */
export function Current() {
  const [feedback, setFeedback] = useState("");
  return <div className="topic-discovery-group"><div className="hd-app" onClickCapture={(event) => {
    if (event.target instanceof Element && event.target.closest("a.hd-original")) {
      event.preventDefault(); setFeedback("Original experience navigation is not connected in this extracted preview.");
    }
  }}>
    <Header savedCount={0} navigate={(path) => setFeedback(`Reference navigation: ${path}. This extracted preview stays on the topic collection.`)} />
    <CollectionPage kind="topics" title="Find your point of view."
      intro="Exceptional stays reveal themselves through the details: a kitchen with a point of view, a restorative ritual, a remarkable building."
      navigate={(path) => setFeedback(`Reference navigation: ${path}. This extracted preview stays on the topic collection.`)}
      onSearch={(criteria) => setFeedback(`Selected demo topic: ${topics.find((topic) => topic.id === criteria.topic)?.name}. The six-topic demo catalog is separate from the production taxonomy.`)} />
    {feedback && <div className="hd-shell hd-storage-alert" role="status">{feedback}</div>}
    <footer className="hd-shell hd-notice">{illustrativeNotice}</footer>
  </div></div>;
}
