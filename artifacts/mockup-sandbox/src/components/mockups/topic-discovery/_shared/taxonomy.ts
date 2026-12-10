import categoryCsv from "./categories.csv?raw";
import topicCsv from "./topics.csv?raw";

export type Domain = "Hotels" | "Cruises";
export type SourceTopic = { topic_id: string; topic_name: string; category_id: string; category_name: string };
export type Category = { category_id: string; category_name: string; proposedLabel: string; domain: Domain; topics: SourceTopic[] };

// RFC-style quoted fields; source text and UUIDs are retained without normalization.
export function csvRecords(csv: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [], value = "", quoted = false;
  for (let i = 0; i < csv.length; i++) {
    const char = csv[i];
    if (char === '"') {
      if (quoted && csv[i + 1] === '"') { value += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && (char === "," || char === "\n")) {
      row.push(value.replace(/\r$/, "")); value = "";
      if (char === "\n") { rows.push(row); row = []; }
    } else value += char;
  }
  if (value || row.length) { row.push(value.replace(/\r$/, "")); rows.push(row); }
  if (quoted) throw new Error("Malformed source taxonomy CSV");
  const headers = rows.shift()!;
  return rows.filter((record) => record.some(Boolean)).map((record) => {
    if (record.length !== headers.length) throw new Error("Malformed taxonomy record");
    return Object.fromEntries(headers.map((header, i) => [header, record[i]]));
  });
}

// Proposals only, keyed by stable original category IDs; not taxonomy mutations.
export const displayProposals: Record<string, string> = {
  "05a801d7-e1d1-4072-a833-14fd1130453e": "Hotel Styles",
  "15738f75-8a17-49a4-bc89-9262c7b5d58c": "Travelers & Trips",
  "fcce4a19-88ef-41f9-88b4-f53f4f918fe4": "Celebrations & Romantic Stays",
  "c58c4ed5-6f77-46bf-b6f1-8f8040b98ed2": "Settings & Nearby Attractions",
  "54d9390e-56fd-45c9-854c-9b674b9f8761": "Adventure & Activities",
  "8765314d-bfc9-4dff-b305-aa36f7fd4829": "Dining, Bars & Nightlife",
  "0edb79f2-949a-4166-9754-f7444a410a59": "Wellness & Retreats",
  "43179e28-af7a-4b30-98b6-7c7ba6e72c7e": "Amenities, Views & Service",
  "88c92dc4-af74-40a0-9515-733c97b97e49": "Rooms & Suites",
  "f1713c89-3330-4573-b177-5dafc33cc37a": "Meetings, Weddings & Events",
  "94c95aab-8b26-4b48-9185-f2a29c9ca628": "Hotel Openings & Updates",
  "89066649-7f26-4f9b-b54d-5716cf4fd947": "Cruise Styles & Itineraries",
  "f2f5c48f-9e48-4213-a060-63ca59216c0a": "Cruises by Traveler & Occasion",
  "ee980f38-fbca-4621-ba32-dd8752c7e28f": "Cruise Onboard Experiences",
};

export const sourceTopics = csvRecords(topicCsv) as SourceTopic[];
const sourceCategories = csvRecords(categoryCsv);
if (new Set(sourceTopics.map((topic) => topic.topic_id)).size !== sourceTopics.length
  || new Set(sourceCategories.map((category) => category.category_id)).size !== sourceCategories.length
  || sourceTopics.some((topic) => !sourceCategories.some((category) => category.category_id === topic.category_id && category.category_name === topic.category_name)))
  throw new Error("Invalid source taxonomy relationships or duplicate IDs");

export const categories: Category[] = sourceCategories.map((category) => ({
  category_id: category.category_id,
  category_name: category.category_name,
  proposedLabel: displayProposals[category.category_id] ?? category.category_name,
  domain: category.category_name.startsWith("Cruise ") ? "Cruises" : "Hotels",
  topics: sourceTopics.filter((topic) => topic.category_id === category.category_id),
}));
export const categoryFor = (topic: SourceTopic) => categories.find((category) => category.category_id === topic.category_id)!;
export function findTopics(query: string, domain: Domain = "Hotels", categoryId = "") {
  const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return categories.filter((category) => category.domain === domain && (!categoryId || category.category_id === categoryId))
    .flatMap((category) => category.topics.filter((topic) => words.every((word) =>
      `${topic.topic_name} ${category.category_name} ${category.proposedLabel}`.toLocaleLowerCase().includes(word))));
}
