import { Pairing } from "./matching";

export function Topics({
  pairings, reviewed, onStart, onAll, onGeography,
}: {
  pairings: Pairing[];
  reviewed: Set<string>;
  onStart: (topic: string) => void;
  onAll: () => void;
  onGeography: () => void;
}) {
  const topics = [...new Set(pairings.map((pairing) => pairing.topic.name))].sort((a, b) => a.localeCompare(b));
  return (
    <main className="shell discovery-page">
      <div className="discovery-nav" aria-label="Explore opportunities">
        <button onClick={onAll}>All opportunities</button>
        <button onClick={onGeography}>By place</button>
        <span aria-current="page">By topic</span>
      </div>
      <div className="eyebrow">Explore by topic</div>
      <h1>Follow what <em>interests you.</em></h1>
      <p className="lede">Choose a topic to see the hotels that could be worth exploring.</p>
      <div className="topic-grid">
        {topics.map((topic) => {
          const matches = pairings.filter((pairing) => pairing.topic.name === topic);
          const remaining = matches.filter((pairing) => !reviewed.has(pairing.id)).length;
          const hotels = new Set(matches.map((pairing) => pairing.hotel.id)).size;
          const lead = matches[0];
          return <article className="topic-card" key={topic}>
            <div className="topic-card-image">
              {lead?.image ? <img src={lead.image.src} alt={lead.image.illustrative ? `Illustrative ${topic} image, not a photo of ${lead.hotel.name}` : `${topic} at ${lead.hotel.name}`} loading="lazy" /> : <span className="missing-image-label">Topic photo unavailable</span>}
            </div>
            <div className="topic-card-body">
              <h2>{topic}</h2>
              <p>{hotels} {hotels === 1 ? "hotel" : "hotels"} with this topic</p>
              <button className="button" disabled={!remaining} onClick={() => onStart(topic)}>
                {remaining ? `Explore ${topic} →` : "All reviewed"}
              </button>
            </div>
          </article>;
        })}
      </div>
      <p className="demo-note">These are suggested topics for the hotels, not verified property claims. Your shortlist carries across all paths.</p>
    </main>
  );
}