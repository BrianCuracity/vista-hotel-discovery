export const publishingBrands = [
  { id: "luxury-columnist", name: "Luxury Columnist", focus: "City stays, thoughtful design, and memorable dining.", topics: ["fine-dining", "architecture", "wellness"] },
  { id: "open-air-journal", name: "Open Air Journal", focus: "Coastal escapes and stays shaped by the outdoors.", topics: ["adventure"] },
  // Additional fictional brands for exercising editable prototype recipient lists.
  { id: "table-notebook", name: "Table Notebook", focus: "Illustrative prototype brand · regional kitchens.", topics: ["fine-dining", "farm-to-table"] },
  { id: "design-dispatch", name: "Design Dispatch", focus: "Illustrative prototype brand · buildings and craft.", topics: ["architecture", "art-hotels"] },
  { id: "city-weekender", name: "City Weekender", focus: "Illustrative prototype brand · city breaks.", topics: ["boutique", "historic"] },
  { id: "slow-stays", name: "Slow Stays", focus: "Illustrative prototype brand · restorative travel.", topics: ["wellness", "romantic"] },
  { id: "wellness-notes", name: "Wellness Notes", focus: "Illustrative prototype brand · spa stays.", topics: ["wellness"] },
];

export type CuratedOpportunity = {
  id: string;
  hotel: string;
  city: string;
  region: string;
  country?: string;
  type: string;
  topicId: string;
  topic: string;
  image: string;
  standout: string;
  source: {
    title: string;
    url: string;
    checkedOn: string;
    evidence: string;
  };
  claimBy: string;
  publication: string;
  publicationStart: string;
  publicationEnd: string;
  /** Optional explicit publisher brand IDs. When set, only these brands see this opportunity. */
  brandIds?: string[];
};

// Curated demonstration opportunities. First three remain Walker, Aman, and Lotte for email templates.
export const curatedOpportunities: CuratedOpportunity[] = [
  {
    id: "walker-hotel-greenwich-village:fine-dining",
    hotel: "Walker Hotel Greenwich Village", city: "New York City", region: "New York", type: "Boutique hotel",
    topicId: "fine-dining", topic: "Fine Dining",
    image: new URL("../../attached_assets/discovery/dining.jpg", import.meta.url).href,
    standout: "Society Cafe serves market-to-table American cuisine using ingredients from the Union Square Greenmarket, in a jazz-inspired dining room.",
    source: {
      title: "Walker Hotel Greenwich Village · Dine & Drink",
      url: "https://www.walkerhotels.com/walker-hotel-greenwich-village/dining",
      checkedOn: "2026-10-30",
      evidence: "Society Cafe describes American cuisine, market-to-table fare with Union Square Greenmarket ingredients, and an intimate, jazz-inspired atmosphere.",
    },
    claimBy: "Nov 2, 2026", publication: "Nov 6–13, 2026", publicationStart: "2026-11-06", publicationEnd: "2026-11-13",
  },
  {
    id: "aman-new-york:architecture",
    hotel: "Aman New York", city: "New York City", region: "New York", type: "Luxury hotel",
    topicId: "architecture", topic: "Architecture & Design",
    image: new URL("../../attached_assets/discovery/architecture.jpg", import.meta.url).href,
    standout: "Aman New York occupies the Crown Building from the seventh floor up, behind a Neo-Classical façade with French Renaissance detailing.",
    source: {
      title: "Aman New York · The Story",
      url: "https://www.aman.com/hotels/aman-new-york/story",
      checkedOn: "2026-10-30",
      evidence: "The Crown Building has a Neo-Classical façade and French Renaissance detailing; from the seventh floor up it houses the 83-suite Aman New York hotel, with Aman Residences at the pinnacle.",
    },
    claimBy: "Nov 3, 2026", publication: "Nov 7–13, 2026", publicationStart: "2026-11-07", publicationEnd: "2026-11-13",
  },
  {
    id: "lotte-new-york-palace:wellness",
    hotel: "Lotte New York Palace", city: "New York City", region: "New York", type: "Luxury hotel",
    topicId: "wellness", topic: "Wellness & Spa",
    image: new URL("../../attached_assets/discovery/wellness-pool.jpg", import.meta.url).href,
    standout: "The hotel's ila Only Spa pairs treatments using farm-grown organic ingredients with sound-healing treatment rooms and a private yoga studio.",
    source: {
      title: "Lotte New York Palace · ila Only Spa",
      url: "https://www.lottenypalace.com/spa-wellness",
      checkedOn: "2026-10-30",
      evidence: "The hotel's spa page lists farm-grown organic treatment ingredients, a private yoga studio, and treatment rooms with sound-healing experiences. No therapeutic outcomes are claimed here.",
    },
    claimBy: "Nov 4, 2026", publication: "Nov 8–13, 2026", publicationStart: "2026-11-08", publicationEnd: "2026-11-13",
  },
  {
    id: "ventana-big-sur:adventure",
    hotel: "Ventana Big Sur", city: "Big Sur", region: "California", type: "Coastal resort",
    topicId: "adventure", topic: "Adventure",
    image: new URL("../../attached_assets/discovery/adventure-forest.jpg", import.meta.url).href,
    standout: "Ventana's Forager's Hike takes guests through Big Sur's redwoods with a local foraging expert to learn wild-food harvesting and ingredient identification.",
    source: {
      title: "Alila Ventana Big Sur · Amenities & Inclusions",
      url: "https://www.ventanabigsur.com/stay/amenities",
      checkedOn: "2026-10-30",
      evidence: "The Forager's Hike is listed among complimentary programs: a hike through the redwoods with a local foraging expert teaching wild-food harvesting techniques and how to spot ingredients.",
    },
    claimBy: "Nov 5, 2026", publication: "Nov 9–13, 2026", publicationStart: "2026-11-09", publicationEnd: "2026-11-13",
  },
  {
    id: "surf-and-sand-laguna-beach:wellness",
    hotel: "Surf & Sand Laguna Beach", city: "Laguna Beach", region: "California", country: "United States", type: "Oceanfront resort",
    topicId: "wellness", topic: "Wellness & Spa",
    image: new URL("../../attached_assets/discovery/california.jpg", import.meta.url).href,
    standout: "Oceanfront Laguna Beach resort with coastal dining and spa offerings directly on the sand.",
    source: {
      title: "Surf & Sand Laguna Beach · Official Website",
      url: "https://www.surfandsandresort.com",
      checkedOn: "2026-12-10",
      evidence: "Property website supplied by Curacity; confirm current resort amenities and editorial facts directly on the official site before publication.",
    },
    claimBy: "Jan 18, 2027", publication: "Feb 1–14, 2027", publicationStart: "2027-02-01", publicationEnd: "2027-02-14",
    brandIds: ["luxury-columnist", "slow-stays"],
  },
  {
    id: "the-kahala-hotel-and-resort:fine-dining",
    hotel: "The Kahala Hotel & Resort", city: "Honolulu", region: "Hawaii", country: "United States", type: "Luxury beachfront resort",
    topicId: "fine-dining", topic: "Fine Dining",
    image: new URL("../../attached_assets/discovery/dining-garden.jpg", import.meta.url).href,
    standout: "Oahu beachfront resort known for destination dining and secluded coastal hospitality outside Waikiki.",
    source: {
      title: "The Kahala Hotel & Resort · Official Website",
      url: "https://www.kahalaresort.com/",
      checkedOn: "2026-12-10",
      evidence: "Property website supplied by Curacity; confirm current dining venues and property details directly on the official site before publication.",
    },
    claimBy: "Jan 19, 2027", publication: "Feb 3–16, 2027", publicationStart: "2027-02-03", publicationEnd: "2027-02-16",
    brandIds: ["luxury-columnist", "table-notebook"],
  },
  {
    id: "outrigger-kaanapali-beach-resort:adventure",
    hotel: "OUTRIGGER Kā'anapali Beach Resort", city: "Lahaina", region: "Hawaii", country: "United States", type: "Beachfront resort",
    topicId: "adventure", topic: "Adventure",
    image: new URL("../../attached_assets/hotels/outrigger-kaanapali.jpg", import.meta.url).href,
    standout: "Beachfront Maui stay on Kā'anapali Beach with ocean activities and Hawaiian cultural programming.",
    source: {
      title: "OUTRIGGER Kā'anapali Beach Resort · Official Website",
      url: "https://www.outrigger.com/hawaii/maui/kaanapali-beach-resort-hotel?utm_medium=referral&utm_source=curacity&campaign=curacity_okb",
      checkedOn: "2026-12-10",
      evidence: "Property website supplied by Curacity; confirm current cultural and ocean programs directly on the official site before publication.",
    },
    claimBy: "Jan 20, 2027", publication: "Feb 5–18, 2027", publicationStart: "2027-02-05", publicationEnd: "2027-02-18",
    brandIds: ["open-air-journal"],
  },
  {
    id: "outrigger-kauai-beach-resort-and-spa:wellness",
    hotel: "OUTRIGGER Kauai Beach Resort & Spa", city: "Lihue", region: "Hawaii", country: "United States", type: "Beachfront resort",
    topicId: "wellness", topic: "Wellness & Spa",
    image: new URL("../../attached_assets/discovery/wellness-pool.jpg", import.meta.url).href,
    standout: "Oceanfront Kauai resort set along a wide stretch of beach with lagoon pools and full-service spa.",
    source: {
      title: "OUTRIGGER Kauai Beach Resort & Spa · Official Website",
      url: "https://www.outrigger.com/hawaii/kauai/outrigger-kauai-beach-resort-spa?utm_medium=referral&utm_source=curacity&campaign=curacity_kbr",
      checkedOn: "2026-12-10",
      evidence: "Property website supplied by Curacity; confirm current spa offerings and property details directly on the official site before publication.",
    },
    claimBy: "Jan 21, 2027", publication: "Feb 6–19, 2027", publicationStart: "2027-02-06", publicationEnd: "2027-02-19",
    brandIds: ["slow-stays", "wellness-notes"],
  },
  {
    id: "boardwalk-boutique-hotel-aruba:boutique",
    hotel: "Boardwalk Boutique Hotel Aruba", city: "Palm Beach", region: "Aruba", country: "Aruba", type: "Boutique hotel",
    topicId: "boutique", topic: "Boutique Hotels",
    image: new URL("../../attached_assets/discovery/caribbean.jpg", import.meta.url).href,
    standout: "Adults-only casita-style boutique retreat set on a former coconut plantation near Palm Beach.",
    source: {
      title: "Boardwalk Boutique Hotel Aruba · Official Website",
      url: "https://boardwalkaruba.com/en",
      checkedOn: "2026-12-10",
      evidence: "Property website supplied by Curacity; confirm current casita layouts and amenities directly on the official site before publication.",
    },
    claimBy: "Jan 22, 2027", publication: "Feb 8–21, 2027", publicationStart: "2027-02-08", publicationEnd: "2027-02-21",
    brandIds: ["city-weekender", "slow-stays"],
  },
  {
    id: "omni-fort-lauderdale:fine-dining",
    hotel: "Omni Fort Lauderdale", city: "Fort Lauderdale", region: "Florida", country: "United States", type: "Waterfront hotel",
    topicId: "fine-dining", topic: "Fine Dining",
    image: new URL("../../attached_assets/hotels/omni-fort-lauderdale.jpg", import.meta.url).href,
    standout: "Waterfront Fort Lauderdale property featuring coastal dining and views over the Intracoastal Waterway.",
    source: {
      title: "Omni Fort Lauderdale · Official Website",
      url: "https://www.omnihotels.com/hotels/fort-lauderdale",
      checkedOn: "2026-12-10",
      evidence: "Property website supplied by Curacity; confirm current restaurant openings and property details directly on the official site before publication.",
    },
    claimBy: "Jan 23, 2027", publication: "Feb 10–23, 2027", publicationStart: "2027-02-10", publicationEnd: "2027-02-23",
    brandIds: ["table-notebook", "city-weekender"],
  },
  {
    id: "burton-house:boutique",
    hotel: "Burton House", city: "Los Angeles", region: "California", country: "United States", type: "Boutique hotel",
    topicId: "boutique", topic: "Boutique Hotels",
    image: new URL("../../attached_assets/discovery/architecture-exterior.jpg", import.meta.url).href,
    standout: "All-suite Beverly Hills-adjacent boutique hotel with residential-style interiors and neighborhood dining.",
    source: {
      title: "Burton House · Official Website",
      url: "https://burtonhousehotel.com/",
      checkedOn: "2026-12-10",
      evidence: "Property website supplied by Curacity; confirm current suite offerings and amenities directly on the official site before publication.",
    },
    claimBy: "Jan 24, 2027", publication: "Feb 12–25, 2027", publicationStart: "2027-02-12", publicationEnd: "2027-02-25",
    brandIds: ["city-weekender", "design-dispatch"],
  },
  {
    id: "grand-hyatt-deer-valley:adventure",
    hotel: "Grand Hyatt Deer Valley", city: "Park City", region: "Utah", country: "United States", type: "Mountain resort",
    topicId: "adventure", topic: "Adventure",
    image: new URL("../../attached_assets/discovery/adventure.jpg", import.meta.url).href,
    standout: "Year-round Wasatch Mountain resort anchoring Deer Valley's East Village with ski-in access and alpine trails.",
    source: {
      title: "Grand Hyatt Deer Valley · Official Website",
      url: "https://www.hyatt.com/grand-hyatt/en-US/slcgp-grand-hyatt-deer-valley",
      checkedOn: "2026-12-10",
      evidence: "Property website supplied by Curacity; confirm current seasonal mountain access and amenities directly on the official site before publication.",
    },
    claimBy: "Jan 25, 2027", publication: "Feb 14–27, 2027", publicationStart: "2027-02-14", publicationEnd: "2027-02-27",
    brandIds: ["open-air-journal", "luxury-columnist"],
  },
  {
    id: "sunset-caribe:adventure",
    hotel: "Sunset Caribe", city: "Ambergris Caye", region: "Belize", country: "Belize", type: "Island resort",
    topicId: "adventure", topic: "Adventure",
    image: new URL("../../attached_assets/discovery/caribbean.jpg", import.meta.url).href,
    standout: "Lagoon-front resort on Ambergris Caye positioned for reef diving, boating, and sunset views.",
    source: {
      title: "Sunset Caribe · Official Website",
      url: "https://www.sunsetcaribebelize.com",
      checkedOn: "2026-12-10",
      evidence: "Property website supplied by Curacity; confirm current island excursions and accommodations directly on the official site before publication.",
    },
    claimBy: "Jan 26, 2027", publication: "Feb 15–28, 2027", publicationStart: "2027-02-15", publicationEnd: "2027-02-28",
    brandIds: ["open-air-journal", "slow-stays"],
  },
  {
    id: "manchester-grand-hyatt-san-diego:fine-dining",
    hotel: "Manchester Grand Hyatt San Diego", city: "San Diego", region: "California", country: "United States", type: "Waterfront hotel",
    topicId: "fine-dining", topic: "Fine Dining",
    image: new URL("../../attached_assets/discovery/dining-table.jpg", import.meta.url).href,
    standout: "Bayfront San Diego towers with elevated rooftop lounge views and coastal dining along the Embarcadero.",
    source: {
      title: "Manchester Grand Hyatt San Diego · Official Website",
      url: "https://www.hyatt.com/grand-hyatt/en-US/sanrs-manchester-grand-hyatt-san-diego?src=prop_sanrs_en_misc_other_curacity_x",
      checkedOn: "2026-12-10",
      evidence: "Property website supplied by Curacity; confirm current restaurants and bayfront venues directly on the official site before publication.",
    },
    claimBy: "Jan 27, 2027", publication: "Feb 16–28, 2027", publicationStart: "2027-02-16", publicationEnd: "2027-02-28",
    brandIds: ["table-notebook", "luxury-columnist"],
  },
  {
    id: "the-manhattan-club:historic",
    hotel: "The Manhattan Club", city: "New York City", region: "New York", country: "United States", type: "Urban suite hotel",
    topicId: "historic", topic: "Historic Hotels",
    image: new URL("../../attached_assets/discovery/new-york.jpg", import.meta.url).href,
    standout: "Midtown Manhattan all-suite stay steps from Carnegie Hall, Central Park, and classic West Side landmarks.",
    source: {
      title: "The Manhattan Club · Official Website",
      url: "https://www.manhattanclub.com/",
      checkedOn: "2026-12-10",
      evidence: "Property website supplied by Curacity; confirm current suite features and neighborhood highlights directly on the official site before publication.",
    },
    claimBy: "Jan 28, 2027", publication: "Feb 18–28, 2027", publicationStart: "2027-02-18", publicationEnd: "2027-02-28",
    brandIds: ["city-weekender"],
  },
  {
    id: "hotel-maverick:adventure",
    hotel: "Hotel Maverick", city: "Grand Junction", region: "Colorado", country: "United States", type: "Boutique hotel",
    topicId: "adventure", topic: "Adventure",
    image: new URL("../../attached_assets/discovery/adventure-forest.jpg", import.meta.url).href,
    standout: "Western Slope boutique basecamp near Colorado National Monument, mountain biking trails, and Grand Valley wine country.",
    source: {
      title: "Hotel Maverick · Official Website",
      url: "https://www.thehotelmaverick.com?utm_source=curacity&utm_medium=email&utm_campaign=brand",
      checkedOn: "2026-12-10",
      evidence: "Property website supplied by Curacity; confirm current dining and outdoor programming directly on the official site before publication.",
    },
    claimBy: "Jan 29, 2027", publication: "Feb 19–28, 2027", publicationStart: "2027-02-19", publicationEnd: "2027-02-28",
    brandIds: ["open-air-journal"],
  },
  {
    id: "century-cruise-line:romantic",
    hotel: "Century Cruise Line", city: "Chongqing", region: "Yangtze River", country: "China", type: "River cruise",
    topicId: "romantic", topic: "Romantic Retreats",
    image: new URL("../../attached_assets/discovery/culture.jpg", import.meta.url).href,
    standout: "Luxury river voyages navigating the Yangtze River and Three Gorges with private balcony suites.",
    source: {
      title: "Century Cruise Line · Official Website",
      url: "https://centurycruise.com/",
      checkedOn: "2026-12-10",
      evidence: "Official website supplied by Curacity; confirm current vessel itineraries and onboard amenities directly on the official site before publication.",
    },
    claimBy: "Jan 30, 2027", publication: "Feb 20–28, 2027", publicationStart: "2027-02-20", publicationEnd: "2027-02-28",
    brandIds: ["slow-stays", "luxury-columnist"],
  },
  {
    id: "slackline-moab:adventure",
    hotel: "Slackline Moab, Outset Collection by Hilton", city: "Moab", region: "Utah", country: "United States", type: "Adventure hotel",
    topicId: "adventure", topic: "Adventure",
    image: new URL("../../attached_assets/discovery/sustainability-landscape.jpg", import.meta.url).href,
    standout: "Red-rock desert basecamp in Moab built for travelers exploring Arches and Canyonlands National Parks.",
    source: {
      title: "Slackline Moab, Outset Collection by Hilton · Official Website",
      url: "https://www.hilton.com/en/hotels/cnymaid-slackline-moab/",
      checkedOn: "2026-12-10",
      evidence: "Property website supplied by Curacity; confirm current property features and opening details directly on the official site before publication.",
    },
    claimBy: "Feb 1, 2027", publication: "Mar 1–14, 2027", publicationStart: "2027-03-01", publicationEnd: "2027-03-14",
    brandIds: ["open-air-journal"],
  },
  {
    id: "hotel-marcel:architecture",
    hotel: "Hotel Marcel", city: "New Haven", region: "Connecticut", country: "United States", type: "Design hotel",
    topicId: "architecture", topic: "Architecture & Design",
    image: new URL("../../attached_assets/discovery/architecture.jpg", import.meta.url).href,
    standout: "Adaptive reuse of Marcel Breuer's landmark Brutalist building designed as an all-electric, net-zero hospitality showcase.",
    source: {
      title: "Hotel Marcel · Official Website",
      url: "https://www.hotelmarcel.com?utm_source=curacity&utm_medium=email&utm_campaign=brand",
      checkedOn: "2026-12-10",
      evidence: "Property website supplied by Curacity; confirm current architectural heritage and sustainability certifications directly on the official site before publication.",
    },
    claimBy: "Feb 2, 2027", publication: "Mar 3–16, 2027", publicationStart: "2027-03-03", publicationEnd: "2027-03-16",
    brandIds: ["design-dispatch", "luxury-columnist"],
  },
  {
    id: "1-hotel-central-park:architecture",
    hotel: "1 Hotel Central Park", city: "New York City", region: "New York", country: "United States", type: "Nature-inspired hotel",
    topicId: "architecture", topic: "Architecture & Design",
    image: new URL("../../attached_assets/discovery/sustainability.jpg", import.meta.url).href,
    standout: "Biophilic sanctuary one block from Central Park pairing reclaimed materials and living greenery with Midtown access.",
    source: {
      title: "1 Hotel Central Park · Official Website",
      url: "https://www.1hotels.com/central-park",
      checkedOn: "2026-12-10",
      evidence: "Property website supplied by Curacity; confirm current design details and dining spaces directly on the official site before publication.",
    },
    claimBy: "Feb 3, 2027", publication: "Mar 5–18, 2027", publicationStart: "2027-03-05", publicationEnd: "2027-03-18",
    brandIds: ["design-dispatch", "luxury-columnist"],
  },
  {
    id: "treehouse-hotel-manchester:boutique",
    hotel: "Treehouse Hotel Manchester", city: "Manchester", region: "England", country: "United Kingdom", type: "Boutique hotel",
    topicId: "boutique", topic: "Boutique Hotels",
    image: new URL("../../attached_assets/discovery/europe.jpg", import.meta.url).href,
    standout: "Playful, sustainability-minded Manchester city hotel blending tactile timber interiors with rooftop views.",
    source: {
      title: "Treehouse Hotel Manchester · Official Website",
      url: "https://www.treehousehotels.com/manchester",
      checkedOn: "2026-12-10",
      evidence: "Property website supplied by Curacity; confirm current dining, rooms, and rooftop details directly on the official site before publication.",
    },
    claimBy: "Feb 4, 2027", publication: "Mar 6–19, 2027", publicationStart: "2027-03-06", publicationEnd: "2027-03-19",
    brandIds: ["city-weekender", "design-dispatch"],
  },
  {
    id: "1-hotel-melbourne:wellness",
    hotel: "1 Hotel Melbourne", city: "Melbourne", region: "Victoria", country: "Australia", type: "Waterfront eco-luxury hotel",
    topicId: "wellness", topic: "Wellness & Spa",
    image: new URL("../../attached_assets/discovery/wellness.jpg", import.meta.url).href,
    standout: "Yarra River waterfront hotel bringing biophilic design and restorative wellness spaces to Melbourne's docklands.",
    source: {
      title: "1 Hotel Melbourne · Official Website",
      url: "https://www.1hotelmelbourne.com",
      checkedOn: "2026-12-10",
      evidence: "Property website supplied by Curacity; confirm current wellness and dining facilities directly on the official site before publication.",
    },
    claimBy: "Feb 5, 2027", publication: "Mar 8–21, 2027", publicationStart: "2027-03-08", publicationEnd: "2027-03-21",
    brandIds: ["luxury-columnist", "wellness-notes"],
  },
  {
    id: "omni-pontoque-resort-punta-de-mita:wellness",
    hotel: "Omni Pontoque Resort at Punta de Mita", city: "Punta de Mita", region: "Nayarit", country: "Mexico", type: "Beachfront resort",
    topicId: "wellness", topic: "Wellness & Spa",
    image: new URL("../../attached_assets/discovery/wellness-treatment.jpg", import.meta.url).href,
    standout: "Riviera Nayarit coastal sanctuary designed around oceanfront relaxation, regional cuisine, and spa rituals.",
    source: {
      title: "Omni Pontoque Resort at Punta de Mita · Official Website",
      url: "https://www.omnihotels.com/hotels/pontoque-punta-de-mita",
      checkedOn: "2026-12-10",
      evidence: "Property website supplied by Curacity; confirm current resort opening details and amenities directly on the official site before publication.",
    },
    claimBy: "Feb 6, 2027", publication: "Mar 10–23, 2027", publicationStart: "2027-03-10", publicationEnd: "2027-03-23",
    brandIds: ["slow-stays", "luxury-columnist"],
  },
];
