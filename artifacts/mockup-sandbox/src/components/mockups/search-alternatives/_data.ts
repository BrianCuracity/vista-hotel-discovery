// Shared sample opportunities for a like-for-like design comparison.
// Official factual statements adapted from curatedOpportunities/propertyReference.
// Pairings, metrics, subscription tiers and future deadlines are illustrative.
export const sampleToday = "2026-11-16";
export const topics = [
  { id: "dining", name: "Fine Dining", image: "/__mockup/images/curated-results/dining.jpg" },
  { id: "design", name: "Architecture & Design", image: "/__mockup/images/curated-results/architecture.jpg" },
  { id: "wellness", name: "Wellness & Spa", image: "/__mockup/images/content-layouts/wellness-treatment.jpg" },
];
export const hotels = [
  { id: "walker", name: "Walker Hotel Greenwich Village", market: "New York City, New York", tier: "Select", image: "/__mockup/images/curated-results/dining.jpg" },
  { id: "aman", name: "Aman New York", market: "New York City, New York", tier: "Elite", image: "/__mockup/images/curated-results/architecture.jpg" },
  { id: "lotte", name: "Lotte New York Palace", market: "New York City, New York", tier: "Premier", image: "/__mockup/images/content-layouts/new-york.jpg" },
];
export const pairings = [
  { id: "walker-dining", hotelId: "walker", topicId: "dining", days: 5, deadline: "Nov 21, 2026", rank: 4, competitors: 10, rate: 13, upside: "High upside", facts: ["Society Cafe serves market-to-table American cuisine.", "The kitchen sources ingredients from the Union Square Greenmarket.", "The dining room takes its cues from jazz-era New York."], source: "https://www.walkerhotels.com/walker-hotel-greenwich-village/dining" },
  { id: "aman-dining", hotelId: "aman", topicId: "dining", days: 8, deadline: "Nov 24, 2026", rank: 6, competitors: 10, rate: 9, upside: "High upside", facts: ["Daily breakfast is served at Arva or in-suite.", "The hotel has 83 suites, with Homes described separately."], source: "https://www.aman.com/system/files/2026-06/Aman-New-York-Factsheet.pdf" },
  { id: "aman-design", hotelId: "aman", topicId: "design", days: 6, deadline: "Nov 22, 2026", rank: 3, competitors: 10, rate: 21, upside: "Growth opportunity", facts: ["The hotel occupies the Crown Building from the seventh floor up.", "The building has a Neo-Classical façade with French Renaissance detailing.", "The hotel comprises 83 suites, separate from the Aman Residences."], source: "https://www.aman.com/hotels/aman-new-york/story" },
  { id: "lotte-wellness", hotelId: "lotte", topicId: "wellness", days: 4, deadline: "Nov 20, 2026", rank: 5, competitors: 10, rate: 12, upside: "High upside", facts: ["The ila Only Spa uses farm-grown organic treatment ingredients.", "Treatment rooms include sound-healing experiences.", "A private yoga studio is part of the spa offering."], source: "https://www.lottenypalace.com/spa-wellness" },
  { id: "walker-wellness", hotelId: "walker", topicId: "wellness", days: 10, deadline: "Nov 26, 2026", rank: 7, competitors: 10, rate: 8, upside: "High upside", facts: ["Guests have complimentary access to Complete Body Fitness.", "Fitness access is listed specifically for the Greenwich Village property."], source: "https://www.walkerhotels.com/faq" },
];
export type Pairing = typeof pairings[number];
