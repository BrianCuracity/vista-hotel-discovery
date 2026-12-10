import photoGroupA from "../attached_assets/hotels/topic-photos-a.json";
import photoGroupB from "../attached_assets/hotels/topic-photos-b.json";
import photoGroupC from "../attached_assets/hotels/topic-photos-c.json";

export type TopicImage = { src: string; credit: string; illustrative: boolean };
export type Hotel = {
  id: string;
  name: string;
  location: string;
  sourceUrl: string;
  heroImage: string;
  imageCredit: string;
  topicImages: Record<string, TopicImage | null>;
  description: string;
  topics: string[];
  topicDetails: Record<string, string>;
};
export type Publisher = {
  id: string;
  name: string;
  sourceUrl: string;
  suggestedFormats: string[];
};

// The names, locations, and official URLs below identify real properties.
// Topics are Curacity prototype ideas, not claims by the hotels.
const hotelProfiles: Array<Omit<Hotel, "id" | "heroImage" | "imageCredit" | "topicImages" | "topicDetails">> = [
  { name: "ʻAlohilani Resort Waikiki Beach", location: "Honolulu, Hawaii", sourceUrl: "https://www.alohilaniresort.com/", description: "A Waikiki Beach resort in Honolulu.", topics: ["beach", "luxury", "wellness", "eco/sustainability"] },
  { name: "Aman New York", location: "New York, New York", sourceUrl: "https://www.aman.com/hotels/aman-new-york", description: "A Manhattan hotel in the Crown Building on Fifth Avenue.", topics: ["luxury", "wellness", "fine dining"] },
  { name: "Omni Atlanta Hotel at Centennial Park", location: "Atlanta, Georgia", sourceUrl: "https://www.omnihotels.com/hotels/atlanta-centennial-park", description: "An Atlanta hotel at Centennial Park.", topics: ["culture/historic", "fine dining", "family"] },
  { name: "The Dupont Circle", location: "Washington, D.C.", sourceUrl: "https://www.doylecollection.com/hotels/the-dupont-circle-hotel", description: "A hotel in Washington, D.C.'s Dupont Circle neighborhood.", topics: ["boutique", "culture/historic", "fine dining"] },
  { name: "The Don CeSar", location: "St. Pete Beach, Florida", sourceUrl: "https://www.doncesar.com/the-don-cesar", description: "A beachfront hotel in St. Pete Beach.", topics: ["beach", "culture/historic", "romance"] },
  { name: "San Diego Mission Bay Resort", location: "San Diego, California", sourceUrl: "https://www.missionbayresort.com/", description: "A resort on San Diego's Mission Bay.", topics: ["family", "beach", "adventure"] },
  { name: "Loews Atlanta Hotel", location: "Atlanta, Georgia", sourceUrl: "https://www.loewshotels.com/atlanta-hotel", description: "A hotel in Midtown Atlanta.", topics: ["fine dining", "luxury", "culture/historic"] },
  { name: "OUTRIGGER Reef Waikiki Beach Resort", location: "Honolulu, Hawaii", sourceUrl: "https://www.outrigger.com/hawaii/oahu/outrigger-reef-waikiki-beach-resort", description: "An oceanfront resort in Waikiki.", topics: ["beach", "culture/historic", "family"] },
  { name: "OUTRIGGER Kāʻanapali Beach Resort", location: "Maui, Hawaii", sourceUrl: "https://www.outrigger.com/hawaii/maui/kaanapali-beach-resort-hotel", description: "A resort on Maui's Kāʻanapali Beach.", topics: ["beach", "family", "culture/historic"] },
  { name: "Park Lane New York", location: "New York, New York", sourceUrl: "https://www.parklanenewyork.com/", description: "A hotel by Central Park in New York City.", topics: ["luxury", "boutique", "culture/historic"] },
  { name: "Pendry Chicago", location: "Chicago, Illinois", sourceUrl: "https://www.pendry.com/chicago/", description: "A hotel in downtown Chicago.", topics: ["boutique", "nightlife", "fine dining"] },
  { name: "Romer Hell’s Kitchen", location: "New York, New York", sourceUrl: "https://www.romerhotels.com/hells-kitchen/the-hotel", description: "A neighborhood hotel in Manhattan's Hell's Kitchen.", topics: ["culture/historic", "nightlife", "boutique"] },
  { name: "Rancho Bernardo Inn", location: "San Diego, California", sourceUrl: "https://www.ranchobernardoinn.com/", description: "A resort in the Rancho Bernardo area of San Diego.", topics: ["wellness", "fine dining", "romance"] },
  { name: "Montage Deer Valley", location: "Park City, Utah", sourceUrl: "https://www.montage.com/deervalley/", description: "A resort in Deer Valley near Park City.", topics: ["adventure", "luxury", "wellness", "eco/sustainability"] },
  { name: "Omni Fort Lauderdale Hotel", location: "Fort Lauderdale, Florida", sourceUrl: "https://www.omnihotels.com/hotels/fort-lauderdale", description: "A hotel in Fort Lauderdale.", topics: ["beach", "fine dining", "luxury"] },
  { name: "The Omni Homestead Resort & Spa", location: "Hot Springs, Virginia", sourceUrl: "https://www.omnihotels.com/hotels/homestead-virginia", description: "A historic resort in Hot Springs, Virginia.", topics: ["culture/historic", "wellness", "family", "eco/sustainability"] },
  { name: "Omni Orlando Resort at ChampionsGate", location: "ChampionsGate, Florida", sourceUrl: "https://www.omnihotels.com/hotels/orlando-championsgate", description: "A resort in the Orlando area.", topics: ["family", "wellness", "adventure"] },
];

// Hotel overview photos depict the named properties. Opportunity photos are
// selected per topic below; three are clearly labeled illustrative images.
// Source provenance does not establish permission to publish property photos.
const hotelPhotos = [
  new URL("../attached_assets/hotels/alohilani.webp", import.meta.url).href,
  new URL("../attached_assets/hotels/aman-new-york.jpg", import.meta.url).href,
  new URL("../attached_assets/hotels/omni-atlanta.jpg", import.meta.url).href,
  new URL("../attached_assets/hotels/dupont-circle.jpg", import.meta.url).href,
  new URL("../attached_assets/hotels/don-cesar.jpg", import.meta.url).href,
  new URL("../attached_assets/hotels/mission-bay.jpg", import.meta.url).href,
  new URL("../attached_assets/hotels/loews-atlanta.jpg", import.meta.url).href,
  new URL("../attached_assets/hotels/outrigger-reef.jpg", import.meta.url).href,
  new URL("../attached_assets/hotels/outrigger-kaanapali.jpg", import.meta.url).href,
  new URL("../attached_assets/hotels/park-lane.jpg", import.meta.url).href,
  new URL("../attached_assets/hotels/pendry-chicago.jpg", import.meta.url).href,
  new URL("../attached_assets/hotels/romer-hells-kitchen.webp", import.meta.url).href,
  new URL("../attached_assets/hotels/rancho-bernardo.jpg", import.meta.url).href,
  new URL("../attached_assets/hotels/montage-deer-valley.webp", import.meta.url).href,
  new URL("../attached_assets/hotels/omni-fort-lauderdale.jpg", import.meta.url).href,
  new URL("../attached_assets/hotels/omni-homestead.jpg", import.meta.url).href,
  new URL("../attached_assets/hotels/omni-orlando.jpg", import.meta.url).href,
];

type PhotoEntry = { file: string; source: string; credit: string };
const photoCatalog: Record<string, Record<string, PhotoEntry>> = {
  ...photoGroupA, ...photoGroupB, ...photoGroupC,
};
const photoAssets = {
  ...import.meta.glob("../attached_assets/hotels/**/*.{jpg,jpeg,png,webp}", {
    eager: true, query: "?url", import: "default",
  }),
  ...import.meta.glob("../attached_assets/generated_images/topics/*.{jpg,jpeg,png,webp}", {
    eager: true, query: "?url", import: "default",
  }),
} as Record<string, string>;

export const hotels: Hotel[] = hotelProfiles.map((hotel, index) => ({
  ...hotel,
  id: `hotel-${index}`,
  heroImage: hotelPhotos[index],
  imageCredit: index === 16 ? "Hotel listing photo" : "Photo from property website",
  topicImages: Object.fromEntries(hotel.topics.map((name) => {
    const entry = photoCatalog[`hotel-${index}`]?.[name];
    if (!entry) return [name, null];
    const src = photoAssets[`../${entry.file}`];
    if (!src) throw new Error(`Missing topic photo asset: ${entry.file}`);
    return [name, { src, credit: entry.credit, illustrative: entry.source.startsWith("AI-generated") }];
  })),
  topicDetails: Object.fromEntries(hotel.topics.map((name) => [
    name,
    `This ${name} topic could be worth exploring at ${hotel.name}. It is a prototype idea, not a verified property claim; use the official property page to research it.`,
  ])),
}));

// Publication names and sites are real. Format suggestions are prototype options.
export const publishers: Publisher[] = [
  { id: "cnt", name: "Condé Nast Traveler", sourceUrl: "https://www.cntraveler.com/", suggestedFormats: ["longform", "guide", "newsletter essay"] },
  { id: "afar", name: "AFAR", sourceUrl: "https://www.afar.com/", suggestedFormats: ["longform", "guide", "newsletter essay"] },
  { id: "inside-hotels", name: "Inside Hotels", sourceUrl: "https://insidehotels.com/", suggestedFormats: ["newsletter essay", "guide", "longform"] },
  { id: "timeout", name: "Time Out", sourceUrl: "https://www.timeout.com/travel", suggestedFormats: ["guide", "listicle", "social"] },
  { id: "forbes", name: "Forbes", sourceUrl: "https://www.forbes.com/travel/", suggestedFormats: ["longform", "guide", "newsletter essay"] },
  { id: "travel-weekly", name: "Travel Weekly", sourceUrl: "https://www.travelweekly.com/", suggestedFormats: ["longform", "guide", "newsletter essay"] },
  { id: "usa-today", name: "USA TODAY", sourceUrl: "https://www.usatoday.com/travel/", suggestedFormats: ["guide", "listicle", "video"] },
  { id: "luxury-travel-magazine", name: "Luxury Travel Magazine", sourceUrl: "https://www.luxurytravelmagazine.com/", suggestedFormats: ["longform", "guide", "newsletter essay"] },
  { id: "vogue", name: "Vogue", sourceUrl: "https://www.vogue.com/living/travel", suggestedFormats: ["longform", "guide", "social"] },
];