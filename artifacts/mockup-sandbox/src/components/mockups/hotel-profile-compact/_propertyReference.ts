/** Manually verified property facts with explicitly fictional prototype contacts. */
export type ReferenceSource = { id: string; title: string; url: string; checkedOn: string; note?: string };
export const factCategories = ["Property Profile", "Rooms & Suites", "Restaurants & Bars", "Amenities & Experiences", "Location & Attractions", "Seasonality & Pricing"] as const;
export const profileAttributes = ["Property type", "Hotel class", "Brand affiliation", "Opening date"] as const;
export type PracticalFact = { label: typeof factCategories[number]; value: string; sourceId?: string; relatedSourceIds?: string[]; emphasis?: string[] };
export const referenceMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
export type PropertySeasonality = {
  months?: Partial<Record<typeof referenceMonths[number], { season: "Low" | "Shoulder" | "High"; sourceId: string }>>;
  rateRange?: { value: string; sourceId: string };
  events?: { value: string; sourceId: string };
};
export type PropertyReferenceData = {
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
export const referenceNotes = { compilation: "Compiled by Curacity." };
const references: Record<string, PropertyReferenceData> = {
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
};
export function getPropertyReference(hotelId: string): PropertyReferenceData {
  return references[hotelId] ?? { facts: [], sources: [] };
}
export function practicalFacts(reference: PropertyReferenceData): PracticalFact[] {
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
