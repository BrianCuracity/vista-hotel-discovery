export const snapshotDate = "2026-11-18";
export const publishers = [
  { id: "luxury", name: "Luxury Columnist", short: "Luxury Columnist" },
  { id: "design", name: "Design Dispatch", short: "Design Dispatch" },
  { id: "table", name: "Table Notebook", short: "Table Notebook" },
  { id: "city", name: "City Weekender", short: "City Weekender" },
  { id: "wellness", name: "Wellness Notes", short: "Wellness Notes" },
  { id: "slow", name: "Slow Stays", short: "Slow Stays" },
];
export type Interest = { publisher: string; date: string };
export type Opportunity = {
  id: string; hotel: string; topic: string; month: string;
  status: "Unassigned" | "Available to publishers" | "Interested" | "Assigned" | "Published";
  audience: string[]; interests: Interest[];
  assigned?: { publisher: string; due: string; creator?: string };
  published?: { date: string; url: string };
};
export const opportunities: Opportunity[] = [
  { id: "lotte-wellness-dec", hotel: "Lotte New York Palace", topic: "Wellness & Spa", month: "2026-12", status: "Available to publishers", audience: ["luxury", "wellness", "slow"], interests: [] },
  { id: "aman-design-dec", hotel: "Aman New York", topic: "Architecture & Design", month: "2026-12", status: "Interested", audience: ["luxury", "design", "city"], interests: [{ publisher: "luxury", date: "2026-12-14" }, { publisher: "design", date: "2026-12-18" }] },
  { id: "walker-dining-dec", hotel: "Walker Hotel Greenwich Village", topic: "Fine Dining", month: "2026-12", status: "Interested", audience: ["table", "city", "luxury"], interests: [{ publisher: "table", date: "2026-12-12" }, { publisher: "city", date: "2026-12-16" }] },
  { id: "lotte-arts-nov", hotel: "Lotte New York Palace", topic: "Arts & Culture", month: "2026-11", status: "Assigned", audience: ["luxury", "design"], interests: [{ publisher: "luxury", date: "2026-11-23" }, { publisher: "design", date: "2026-11-25" }], assigned: { publisher: "luxury", due: "2026-11-23", creator: "Creator A" } },
  { id: "aman-wellness-nov", hotel: "Aman New York", topic: "Wellness & Spa", month: "2026-11", status: "Assigned", audience: ["wellness", "slow"], interests: [{ publisher: "wellness", date: "2026-11-16" }], assigned: { publisher: "wellness", due: "2026-11-16" } },
  { id: "walker-arts-oct", hotel: "Walker Hotel Greenwich Village", topic: "Arts & Culture", month: "2026-10", status: "Published", audience: ["city", "design"], interests: [{ publisher: "city", date: "2026-10-25" }], assigned: { publisher: "city", due: "2026-10-25", creator: "Creator B" }, published: { date: "2026-10-25", url: "https://example.org/city-weekender/walker-arts" } },
  { id: "aman-dining-jan", hotel: "Aman New York", topic: "Fine Dining", month: "2027-01", status: "Unassigned", audience: [], interests: [] },
  { id: "walker-wellness-dec", hotel: "Walker Hotel Greenwich Village", topic: "Wellness & Spa", month: "2026-12", status: "Available to publishers", audience: ["wellness", "slow"], interests: [] },
];
export const publisherName = (id: string) => publishers.find(p => p.id === id)?.name ?? id;
export const monthLabel = (month: string) => new Date(`${month}-01T12:00:00Z`).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
export const dateLabel = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
export const isOpen = (o: Opportunity) => o.status === "Available to publishers" || o.status === "Interested";
export const isOverdue = (o: Opportunity) => o.status === "Assigned" && !!o.assigned && o.assigned.due < snapshotDate;
