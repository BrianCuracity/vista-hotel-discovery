// Local copy of the hotel fixtures used by the search-alternatives exploration.
// Only current hotel-topic opportunity fields are retained; obsolete comparison
// metrics from that fixture are intentionally not carried into this baseline.
export const publishingBrands = [
  { id: "luxury-columnist", name: "Luxury Columnist", focus: "City stays, thoughtful design, and memorable dining." },
  { id: "open-air-journal", name: "Open Air Journal", focus: "Coastal escapes and stays shaped by the outdoors." },
  { id: "table-notebook", name: "Table Notebook", focus: "Illustrative prototype brand · regional kitchens." },
  { id: "design-dispatch", name: "Design Dispatch", focus: "Illustrative prototype brand · buildings and craft." },
  { id: "city-weekender", name: "City Weekender", focus: "Illustrative prototype brand · city breaks." },
  { id: "slow-stays", name: "Slow Stays", focus: "Illustrative prototype brand · restorative travel." },
  { id: "wellness-notes", name: "Wellness Notes", focus: "Illustrative prototype brand · spa stays." },
];

export const opportunities = [
  {
    id: "walker-dining", hotelId: "walker", hotel: "Walker Hotel Greenwich Village", city: "New York City", region: "New York",
    type: "Boutique hotel", topicId: "dining", topic: "Fine Dining", image: "/__mockup/images/curated-results/dining.jpg",
    standout: "Society Cafe serves market-to-table American cuisine using ingredients from the Union Square Greenmarket.",
    claimBy: "Nov 21, 2026", source: "https://www.walkerhotels.com/walker-hotel-greenwich-village/dining",
  },
  {
    id: "aman-design", hotelId: "aman", hotel: "Aman New York", city: "New York City", region: "New York",
    type: "Luxury hotel", topicId: "design", topic: "Architecture & Design", image: "/__mockup/images/curated-results/architecture.jpg",
    standout: "The hotel occupies the Crown Building from the seventh floor up, behind a Neo-Classical façade with French Renaissance detailing.",
    claimBy: "Nov 22, 2026", source: "https://www.aman.com/hotels/aman-new-york/story",
  },
  {
    id: "aman-dining", hotelId: "aman", hotel: "Aman New York", city: "New York City", region: "New York",
    type: "Luxury hotel", topicId: "dining", topic: "Fine Dining", image: "/__mockup/images/curated-results/dining.jpg",
    standout: "Daily breakfast is served at Arva or in-suite. The hotel has 83 suites, with Homes described separately.",
    claimBy: "Nov 24, 2026", source: "https://www.aman.com/system/files/2026-06/Aman-New-York-Factsheet.pdf",
  },
  {
    id: "lotte-wellness", hotelId: "lotte", hotel: "Lotte New York Palace", city: "New York City", region: "New York",
    type: "Luxury hotel", topicId: "wellness", topic: "Wellness & Spa", image: "/__mockup/images/content-layouts/wellness-treatment.jpg",
    standout: "The ila Only Spa uses farm-grown organic treatment ingredients, with sound-healing treatment rooms and a private yoga studio.",
    claimBy: "Nov 20, 2026", source: "https://www.lottenypalace.com/spa-wellness",
  },
  {
    id: "walker-wellness", hotelId: "walker", hotel: "Walker Hotel Greenwich Village", city: "New York City", region: "New York",
    type: "Boutique hotel", topicId: "wellness", topic: "Wellness & Spa", image: "/__mockup/images/content-layouts/wellness-treatment.jpg",
    standout: "Guests have complimentary access to Complete Body Fitness, listed specifically for the Greenwich Village property.",
    claimBy: "Nov 26, 2026", source: "https://www.walkerhotels.com/faq",
  },
];

export type Opportunity = typeof opportunities[number];
