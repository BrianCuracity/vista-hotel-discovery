import { destinations } from "./catalog";
import { destinationContext, geographies } from "./geography";

export function DestinationOptionGroups() {
  const groups = [
    { label: "Regions & states · broader searches", kinds: ["region", "state"] },
    { label: "Countries & territories · broader searches", kinds: ["country", "territory"] },
    { label: "Cities & travel areas", kinds: ["city", "travel-area"] },
  ];
  return <>{groups.map((group) => <optgroup label={group.label} key={group.label}>
    {destinations.filter((destination) => group.kinds.includes(geographies.find((place) => place.id === destination.id)?.kind ?? ""))
      .map((destination) => <option key={destination.id} value={destination.id}>{destination.name} — {destinationContext(destination.id)}</option>)}
  </optgroup>)}</>;
}

export function DestinationOptions({ value, onChange, className = "", id }: {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  id?: string;
}) {
  const selected = destinations.find((destination) => destination.id === value);
  const selectedGeo = geographies.find((place) => place.id === value);
  const selectedInCatalog = Boolean(selected);
  return <select
    id={id}
    className={className}
    aria-label="Filter by destination"
    value={value}
    onChange={(event) => onChange(event.target.value)}
  >
    <option value="">All destinations</option>
    {value && !selectedInCatalog && <option value={value}>{selectedGeo?.name ?? value}</option>}
    <DestinationOptionGroups />
  </select>;
}

export default DestinationOptions;
