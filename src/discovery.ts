import { Hotel } from "./data";
import { Pairing } from "./matching";

export const regions = ["Northeast", "Mid-Atlantic", "Southeast", "Midwest", "Mountain West", "Pacific", "Hawaii"] as const;
export type Region = typeof regions[number];
export type DiscoveryScope =
  | { kind: "all" }
  | { kind: "region"; value: Region }
  | { kind: "topic"; value: string }
  | { kind: "hotel"; value: string };

export function regionForHotel(hotel: Hotel): Region {
  const state = hotel.location.split(", ").at(-1);
  switch (state) {
    case "New York": return "Northeast";
    case "Washington, D.C.":
    case "D.C.":
    case "Virginia": return "Mid-Atlantic";
    case "Florida":
    case "Georgia": return "Southeast";
    case "Illinois": return "Midwest";
    case "Utah": return "Mountain West";
    case "California": return "Pacific";
    case "Hawaii": return "Hawaii";
    default: throw new Error(`No discovery region configured for ${hotel.location}`);
  }
}

export function matchesScope(pairing: Pairing, scope: DiscoveryScope): boolean {
  switch (scope.kind) {
    case "all": return true;
    case "region": return regionForHotel(pairing.hotel) === scope.value;
    case "topic": return pairing.topic.name === scope.value;
    case "hotel": return pairing.hotel.id === scope.value;
  }
}

export function scopeName(scope: DiscoveryScope, hotels: Hotel[]): string {
  switch (scope.kind) {
    case "all": return "All opportunities";
    case "region": return scope.value;
    case "topic": return `${scope.value[0].toUpperCase()}${scope.value.slice(1)} stories`;
    case "hotel": {
      const hotel = hotels.find((item) => item.id === scope.value);
      if (!hotel) throw new Error(`Unknown discovery hotel: ${scope.value}`);
      return hotel.name;
    }
  }
}