/** Manually verified property facts with explicitly fictional prototype contacts. */
export type ReferenceSource = { id: string; title: string; url: string; checkedOn: string; note?: string };
export const factCategories = ["Property Profile", "Rooms & Suites", "Restaurants & Bars", "Amenities & Experiences", "Location & Attractions", "Seasonality & Pricing"] as const;
export const profileAttributes = ["Property type", "Hotel class", "Brand affiliation", "Opening date"] as const;
export type PracticalFact = { label: typeof factCategories[number]; value: string; sourceId?: string; relatedSourceIds?: string[]; emphasis?: string[] };
export const referenceMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
export type PropertySeasonality = {
  months?: Partial<Record<typeof referenceMonths[number], { season: "Low" | "Shoulder" | "High"; sourceId: string }>>;
  /** Include currency, nightly basis and the dated indicative period in the sourced value. */
  rateRange?: { value: string; sourceId: string };
  events?: { value: string; sourceId: string };
};
export type PropertyReference = {
  facts: PracticalFact[];
  sources: ReferenceSource[];
  seasonality?: PropertySeasonality;
  assets?: { pressKit?: string; photoLibrary?: string };
  contact?: { name: string; department: string; email: string; isDemo: true };
};
export type ReferenceOpportunity = {
  id: string; hotel: string; city: string; region: string; topicId: string; topic: string;
  source: { title: string; url: string; checkedOn: string; evidence: string };
};
const checkedOn = "2026-11-16";
const source = (id: string, title: string, url: string, note?: string): ReferenceSource => ({ id, title, url, checkedOn, ...(note ? { note } : {}) });
// Keep earlier verification dates for retained records, rather than implying a fresh review.
const reviewedSource = (...args: Parameters<typeof source>): ReferenceSource => ({ ...source(...args), checkedOn: "2026-11-25" });
export const unavailableFact = "Not verified";
export function factSourceIds(fact: PracticalFact): string[] {
  return [...new Set([...(fact.sourceId ? [fact.sourceId] : []), ...(fact.relatedSourceIds ?? [])])];
}
export function seasonalityFact(seasonality: PropertySeasonality = {}): PracticalFact {
  const groups = new Map<string, number[]>();
  const sourceIds = new Set<string>();
  referenceMonths.forEach((month, index) => {
    const monthly = seasonality.months?.[month];
    const season = monthly?.season ?? unavailableFact;
    groups.set(season, [...(groups.get(season) ?? []), index]);
    if (monthly) sourceIds.add(monthly.sourceId);
  });
  const monthRanges = (indices: number[]) => {
    const ranges: string[] = [];
    for (let index = 0; index < indices.length; index++) {
      const start = indices[index];
      let end = start;
      while (indices[index + 1] === end + 1) end = indices[++index];
      ranges.push(start === end ? referenceMonths[start] : `${referenceMonths[start]}–${referenceMonths[end]}`);
    }
    return ranges.join(", ");
  };
  if (seasonality.rateRange) sourceIds.add(seasonality.rateRange.sourceId);
  if (seasonality.events) sourceIds.add(seasonality.events.sourceId);
  const [sourceId, ...relatedSourceIds] = sourceIds;
  return {
    label: "Seasonality & Pricing",
    value: [
      ...[...groups].map(([season, months]) => `${monthRanges(months)}: ${season}`),
      `Rate Range: ${seasonality.rateRange?.value ?? unavailableFact}`,
      `Demand-driving events: ${seasonality.events?.value ?? unavailableFact}`,
    ].join("\n"),
    ...(sourceId ? { sourceId, ...(relatedSourceIds.length ? { relatedSourceIds } : {}) } : {}),
  };
}
export function propertyProfileFact(profile: Partial<Record<typeof profileAttributes[number], string>> = {}, sourceId?: string): PracticalFact {
  return {
    label: "Property Profile",
    value: profileAttributes.map(attribute => `${attribute}: ${profile[attribute] ?? unavailableFact}`).join("\n"),
    ...(sourceId ? { sourceId } : {}),
  };
}
export const referenceNotes = {
  compilation: "Compiled by Curacity.",
};
const references: Record<string, PropertyReference> = {
  "lotte-new-york-palace": {
    facts: [
      propertyProfileFact({
        "Property type": "Urban hotel",
        "Brand affiliation": "Lotte Hotels & Resorts",
        "Opening date": "1981 as the Helmsley Palace; Lotte name since 2015",
      }, "profile"),
      { label: "Rooms & Suites", value: "909 rooms and suites · official press inventory (2021); current total not reconfirmed", sourceId: "inventory", emphasis: ["909"] },
      { label: "Restaurants & Bars", value: "Villard (breakfast); Gold Room (cocktails and shared plates); Pomme Palais (bakery).", sourceId: "dining", emphasis: ["Villard", "Gold Room", "Pomme Palais"] },
      { label: "Amenities & Experiences", value: "On-site ila Only Spa, fitness center and Cedric Salon. Historic Villard Houses spaces include the Madison Avenue Courtyard, Drawing Room and Library.", sourceId: "facilities", relatedSourceIds: ["history"], emphasis: ["ila Only Spa", "Villard Houses"] },
      { label: "Location & Attractions", value: "Midtown Manhattan. Museum of Modern Art (MoMA), St. Patrick’s Cathedral and Rockefeller Center.", sourceId: "neighborhood", relatedSourceIds: ["profile"], emphasis: ["Midtown Manhattan"] },
      seasonalityFact(),
    ],
    contact: { name: "Jordan Ellis", department: "Director of Marketing", email: "jordan.ellis@lotte-palace.example", isDemo: true },
    sources: [
      source("faq", "Lotte New York Palace · FAQs", "https://www.lottenypalace.com/faq"),
      source("contact", "Lotte New York Palace · Contact", "https://www.lottenypalace.com/contact"),
      source("inventory", "Lotte New York Palace · Official press archive", "https://www.lottenypalace.com/press", "909 rooms and suites is stated in the May 24, 2021 release. This is a historical published inventory, not confirmation of today's operating total."),
      reviewedSource("dining", "Lotte New York Palace · Dining", "https://www.lottenypalace.com/dining", "Selected venues, not a complete dining directory."),
      reviewedSource("facilities", "Lotte New York Palace · Property overview", "https://www.lottenypalace.com/profile"),
      reviewedSource("history", "Lotte New York Palace · Historic spaces", "https://www.lottenypalace.com/hotel-history"),
      reviewedSource("neighborhood", "Lotte New York Palace · New York City attractions", "https://www.lottenypalace.com/experience-nyc", "Attraction names only; distances and walking times are not reproduced."),
      reviewedSource("profile", "Lotte New York Palace · Hotel and history", "https://www.lottenypalace.com/nyc-hotel", "Confirms the original 1981 hotel opening and the 2015 Lotte acquisition and renaming. Market-class classification: not verified; the hotel's use of “luxury” is not treated as a sourced classification."),
    ],
  },
  "walker-hotel-greenwich-village": {
    facts: [
      propertyProfileFact({
        "Property type": "Boutique hotel",
        "Brand affiliation": "Walker Hotels",
      }, "profile"),
      { label: "Rooms & Suites", value: "Grove Queen, Bedford Double and Waverly King room types; total inventory and suite count: Not verified.", sourceId: "rooms", emphasis: ["Grove Queen", "Bedford Double", "Waverly King"] },
      { label: "Restaurants & Bars", value: "Society Cafe and bar serves seasonal American cuisine.", sourceId: "dining", emphasis: ["Society Cafe"] },
      { label: "Amenities & Experiences", value: "Access to outside provider Complete Body Fitness. On-site spa facilities: Not verified. The Parlour, off the lobby, has a library fireplace and hosts live music.", sourceId: "faq", relatedSourceIds: ["dining"], emphasis: ["Complete Body Fitness", "The Parlour"] },
      { label: "Location & Attractions", value: "Greenwich Village, New York City. Washington Square Park, Whitney Museum of American Art and Blue Note jazz club.", sourceId: "neighborhood", emphasis: ["Greenwich Village"] },
      seasonalityFact(),
    ],
    contact: { name: "Casey Rowan", department: "Marketing Lead", email: "casey.rowan@walker-greenwich.example", isDemo: true },
    sources: [
      reviewedSource("faq", "Walker Hotels · FAQs", "https://www.walkerhotels.com/faq", "Fitness and front desk details are explicitly for Greenwich Village. The on-site gym described for Tribeca is not attributed to this hotel."),
      reviewedSource("rooms", "Walker Greenwich Village · Guest rooms", "https://www.walkerhotels.com/walker-hotel-greenwich-village/guest-rooms", "Room categories are listed; total inventory and suite count were not verified."),
      reviewedSource("dining", "Walker Greenwich Village · Dine & Drink", "https://www.walkerhotels.com/walker-hotel-greenwich-village/dining"),
      reviewedSource("neighborhood", "Walker Greenwich Village · Neighborhood", "https://www.walkerhotels.com/walker-hotel-greenwich-village/Neighborhood/"),
      reviewedSource("profile", "Walker Hotels · Brand and properties", "https://www.walkerhotels.com/", "Lists Greenwich Village within the boutique hotel brand. Opening year and market-class classification were not verified; marketing descriptions are not a classification source."),
    ],
  },
  "aman-new-york": {
    facts: [
      propertyProfileFact({
        "Property type": "Urban hotel",
        "Brand affiliation": "Aman",
      }, "factsheet"),
      { label: "Rooms & Suites", value: "83 hotel suites · Homes are described separately in the June 2026 fact sheet.", sourceId: "factsheet", emphasis: ["83"] },
      { label: "Restaurants & Bars", value: "Arva (Italian); Akari (Japanese, with an omakase counter); Lounge Bar.", sourceId: "factsheet", emphasis: ["Arva", "Akari", "Lounge Bar"] },
      { label: "Amenities & Experiences", value: "On-site Aman Spa with six treatment rooms, two private Spa Houses and a 20-metre indoor pool. Year-round Garden Terrace and The Jazz Club, a live-music venue.", sourceId: "factsheet", emphasis: ["Aman Spa", "six", "two", "20-metre", "Garden Terrace", "The Jazz Club"] },
      { label: "Location & Attractions", value: "Midtown Manhattan. Central Park and Rockefeller Center.", sourceId: "factsheet", emphasis: ["Midtown Manhattan"] },
      seasonalityFact(),
    ],
    contact: { name: "Morgan Avery", department: "Director of Marketing", email: "morgan.avery@aman-new-york.example", isDemo: true },
    sources: [
      reviewedSource("factsheet", "Aman New York · Official fact sheet (June 2026 PDF)", "https://www.aman.com/system/files/2026-06/Aman-New-York-Factsheet.pdf", "Inventory and venue names reflect this dated document. Opening year and market-class classification were not verified in this source; an announced opening is not confirmation of the actual opening."),
      source("contact", "Aman New York · Contact", "https://www.aman.com/hotels/aman-new-york/contact-us"),
    ],
  },
  "ventana-big-sur": {
    facts: [
      propertyProfileFact({
        "Property type": "Resort",
        "Brand affiliation": "Alila",
        "Opening date": "1975 as Ventana Inn",
      }, "profile"),
      { label: "Rooms & Suites", value: "54 guest rooms and suites", sourceId: "faq", emphasis: ["54"] },
      { label: "Restaurants & Bars", value: "The Sur House (Mediterranean-inspired, California-sourced cuisine); SurStream (Airstream serving pizzas, salads and drinks).", sourceId: "dining", emphasis: ["The Sur House", "SurStream"] },
      { label: "Amenities & Experiences", value: "On-site Spa Alila offers massages and facials, with outdoor treatment cabanas and a fitness center. Ocean Meadow Pool, Mountain Pool, Japanese hot baths and an infinity-edge hot tub.", sourceId: "spa", relatedSourceIds: ["pools"], emphasis: ["Spa Alila", "Ocean Meadow Pool", "Mountain Pool"] },
      { label: "Location & Attractions", value: "Big Sur, California. Pfeiffer Big Sur State Park, Andrew Molera State Park and Henry Miller Library.", sourceId: "neighborhood", emphasis: ["Big Sur, California"] },
      seasonalityFact(),
    ],
    contact: { name: "Taylor Quinn", department: "Marketing Lead", email: "taylor.quinn@ventana-big-sur.example", isDemo: true },
    sources: [
      source("faq", "Alila Ventana Big Sur · FAQs", "https://www.ventanabigsur.com/faqs", "The group-stay FAQ states 54 guest rooms and suites; the resort overview also describes 54 suites."),
      source("amenities", "Alila Ventana Big Sur · Amenities & Inclusions", "https://www.ventanabigsur.com/stay/amenities"),
      source("contact", "Alila Ventana Big Sur · Contact", "https://www.ventanabigsur.com/contact"),
      reviewedSource("dining", "Alila Ventana Big Sur · Dining", "https://www.ventanabigsur.com/dining", "Selected venues, not a complete dining directory."),
      reviewedSource("spa", "Alila Ventana Big Sur · Spa Alila", "https://www.ventanabigsur.com/spa/"),
      reviewedSource("pools", "Alila Ventana Big Sur · Pools & Bath Houses", "https://www.ventanabigsur.com/pools-bath-houses"),
      reviewedSource("neighborhood", "Alila Ventana Big Sur · Landmarks & Destinations", "https://www.ventanabigsur.com/landmarks-destinations", "Attraction names only; current park access and event schedules are not verified here."),
      reviewedSource("profile", "Alila Ventana Big Sur · Resort and history", "https://www.ventanabigsur.com/resort", "States the resort originally opened in 1975 as Ventana Inn. Market-class classification: not verified; star ratings and awards are not converted into a market class."),
    ],
  },
};
export function getPropertyReference(hotelId: string): PropertyReference {
  return references[hotelId] ?? { facts: [], sources: [] };
}
export function practicalFacts(reference: PropertyReference): PracticalFact[] {
  return factCategories.map(label => (label === "Seasonality & Pricing" && reference.seasonality ? seasonalityFact(reference.seasonality) : reference.facts.find(fact => fact.label === label)) ??
    (label === "Property Profile" ? propertyProfileFact() : label === "Seasonality & Pricing" ? seasonalityFact() : { label, value: unavailableFact }));
}
export function referenceSources(item: ReferenceOpportunity): ReferenceSource[] {
  const sources = getPropertyReference(item.id.split(":")[0]).sources;
  return item.source.url && !sources.some(s => s.url === item.source.url)
    ? [...sources, { id: "topic", title: item.source.title, url: item.source.url, checkedOn: item.source.checkedOn }]
    : sources;
}
export function buildFactSheet(item: ReferenceOpportunity): string {
  const reference = getPropertyReference(item.id.split(":")[0]);
  const contact = reference.contact;
  const facts = practicalFacts(reference);
  return [
    "CURACITY · FACTUAL REFERENCE", item.hotel, `${item.city}, ${item.region}`,
    referenceNotes.compilation, "", "PROPERTY FACTS",
    ...facts.map(fact => `${fact.label}: ${fact.value}${factSourceIds(fact).length ? ` [${factSourceIds(fact).join(", ")}]` : ""}`),
    "", `SELECTED TOPIC · ${item.topic}`,
    item.source.url ? item.source.evidence : "Unavailable · no verified official property evidence for this selected topic.",
    item.source.url ? `Source: ${item.source.title} · ${item.source.url} · Checked ${item.source.checkedOn}` : "The planning requirement or illustrative fixture is not evidence of an offering.",
    "", "HOTEL CONTACT",
    ...(contact ? [contact.name, contact.department, `Email: ${contact.email}`] : ["No hotel contact listed."]),
    "", "PROVENANCE · OFFICIAL SOURCES",
    ...referenceSources(item).flatMap(s => [`[${s.id}] ${s.title}`, s.url, `Checked ${s.checkedOn}`, ...(s.note ? [s.note] : [])]),
    "",
  ].join("\n");
}
