import { topics, destinations, type SearchCriteria } from "./demoCatalog";
import { DiscoveryImage } from "./Extracted";
function DestinationDoor({destination,onClick}: {destination: typeof destinations[number];onClick:()=>void}) { return <button onClick={onClick}>{destination.name}</button>; }
export function CollectionPage({ kind, title, intro, navigate, onSearch }: {
  kind: "topics" | "destinations";
  title: string;
  intro: string;
  navigate: (path: string) => void;
  onSearch: (criteria: SearchCriteria) => void;
}) {
  const isTopic = kind === "topics";
  return <main className="hd-shell">
    <header className="hd-page-head">
      <button className="hd-breadcrumb" onClick={() => navigate("/")}>← Back to discovery</button>
      <p className="hd-eyebrow">{isTopic ? "Choose a lens" : "Choose a place"}</p>
      <h1>{title}</h1><p>{intro}</p>
    </header>
    <div className="hd-collection">
      {isTopic ? topics.map((topic) => <button className="hd-collection-card" key={topic.id} onClick={() => onSearch({ topic: topic.id })}>
        <DiscoveryImage src={topic.image} alt={`Illustrative ${topic.name} experience`} />
        <span className="hd-collection-copy"><h2>{topic.name}</h2><p>{topic.description}</p></span>
      </button>) : destinations.map((destination) => <DestinationDoor key={destination.id} destination={destination} onClick={() => onSearch({ destination: destination.id })} />)}
    </div>
  </main>;
}

