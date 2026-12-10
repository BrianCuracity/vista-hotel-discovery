import { hotels } from "./catalog.ts";

export const contentTypes = [
  { id: "review", name: "Hotel Review", helper: "your firsthand evaluation of a stay, ending in a verdict" },
  { id: "comparison", name: "Comparison", helper: "this hotel against one or more specific alternatives" },
  { id: "list", name: "Curated List", helper: "a selection or ranking of hotels (“best hotels for…”)" },
  { id: "destination", name: "Destination Guide", helper: "a guide to a place or trip, where the hotel is where to stay" },
  { id: "news", name: "News", helper: "a timely announcement such as an opening, renovation, event, or new offering" },
  { id: "feature", name: "Feature/Profile", helper: "a story about the hotel's people, history, design, or a trend" },
  { id: "practical", name: "Practical Guide/FAQ", helper: "how-to or need-to-know information: fees, policies, booking tips, points" },
  { id: "other", name: "Other (specify)", helper: "describe the main purpose if none of the listed types fits" },
] as const;
export type ContentType = typeof contentTypes[number]["id"];
export type Purpose = { type: ContentType | ""; other: string };
// Publisher identities available in the shared browser-local preview profile.
export const previewPublishers = [
  { id: "cnt", name: "Condé Nast Traveler" }, { id: "afar", name: "AFAR" },
  { id: "inside-hotels", name: "Inside Hotels" }, { id: "timeout", name: "Time Out" },
  { id: "forbes", name: "Forbes" }, { id: "travel-weekly", name: "Travel Weekly" },
  { id: "usa-today", name: "USA TODAY" }, { id: "luxury-travel-magazine", name: "Luxury Travel Magazine" },
  { id: "vogue", name: "Vogue" },
] as const;
export type Plan = { title: string; purpose: Purpose; hotelIds: string[]; expectedDate: string };
export type Draft = Plan & { id: string; publisherId: string };
export type Publication = { purpose: Purpose; hotelIds: string[]; url: string; actualDate: string };
export type Project = Plan & {
  id: string; publisherId: string; claimedPurpose: Purpose; claimedHotelIds: string[];
  status: "claimed" | "in-progress" | "finished";
  history: { status: Project["status"]; at: string }[];
  publication?: Publication;
};
export type ContentState = { version: 2; projects: Project[]; drafts: Draft[] };
export type ContentStage = "gathering" | "in-progress" | "published";
export const contentStage = (status?: Project["status"]): ContentStage => status === "finished" ? "published" : status === "in-progress" ? "in-progress" : "gathering";
export const stageLabel = (status?: Project["status"]) => status === "finished" ? "Published" : status === "in-progress" ? "In progress" : "Gathering hotels";
export const contentStorageKey = "curacity-content-projects-v1";
// Keep the same key so older tabs detect the migration rather than silently forking data.
export const emptyContent = (): ContentState => ({ version: 2, projects: [], drafts: [] });
export const newDraft = (): Draft => ({ id: crypto.randomUUID(), publisherId: "", title: "", purpose: { type: "", other: "" }, hotelIds: [], expectedDate: "" });
export function addDraft(state: ContentState, draft: Draft): ContentState {
  if (state.projects.some((project) => project.id === draft.id) || state.drafts.some((item) => item.id === draft.id)) throw new Error("This piece already exists. No draft was replaced.");
  return { ...state, drafts: [...state.drafts, draft] };
}
export function updateDraft(state: ContentState, draft: Draft, expectedDraft: Draft): ContentState {
  const current = state.drafts.find((item) => item.id === draft.id);
  if (!current || JSON.stringify(current) !== JSON.stringify(expectedDraft)) throw new Error("This draft changed or was removed in another tab. Review the current piece before retrying. Your stale edits were not saved.");
  return { ...state, drafts: state.drafts.map((item) => item.id === draft.id ? draft : item) };
}
export function deleteDraft(state: ContentState, expectedDraft: Draft): ContentState {
  const current = state.drafts.find((item) => item.id === expectedDraft.id);
  if (!current || JSON.stringify(current) !== JSON.stringify(expectedDraft)) throw new Error("This draft changed in another tab. Review it before deleting.");
  return { ...state, drafts: state.drafts.filter((item) => item.id !== expectedDraft.id) };
}
export function localToday(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
export function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < "0001-01-01") return false;
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
export const purposeLabel = (purpose: Purpose) => `${contentTypes.find((item) => item.id === purpose.type)?.name ?? "Not selected"}${purpose.type === "other" ? `: ${purpose.other}` : ""}`;
export function contentTitle(plan: Pick<Plan, "title" | "purpose" | "hotelIds">): string {
  if (plan.title.trim()) return plan.title.trim();
  const purpose = plan.purpose.type ? purposeLabel(plan.purpose) : "Untitled piece";
  const selected = plan.hotelIds.map((id) => hotels.find((hotel) => hotel.id === id)?.name).filter(Boolean);
  return selected.length ? `${purpose} · ${selected.join(", ")}` : purpose;
}
export function purposeError(purpose: Purpose): string {
  if (!contentTypes.some((item) => item.id === purpose.type)) return "Choose the main purpose of your piece.";
  if (purpose.type === "other" && (purpose.other.trim().length < 5 || !/\p{L}{3}/u.test(purpose.other))) return "Describe the other purpose with at least 5 characters and a meaningful word.";
  return "";
}
export function hotelError(purpose: Purpose, ids: string[]): string {
  if (ids.some((id) => !hotels.some((hotel) => hotel.id === id))) return "Choose hotels from the discovery collection.";
  const count = new Set(ids).size;
  if (purpose.type === "review" && count !== 1) return "A Hotel Review requires exactly one hotel.";
  if (["comparison", "list"].includes(purpose.type) && count < 2) return "Comparison and Curated List require at least two hotels.";
  return count < 1 ? "Select at least one hotel." : "";
}
export function planError(plan: Plan): string {
  return purposeError(plan.purpose) || hotelError(plan.purpose, plan.hotelIds)
    || (!validDate(plan.expectedDate) ? "Enter a valid planned publication date." : "");
}
export function publicationError(publication: Publication, today = localToday()): string {
  const issue = purposeError(publication.purpose) || hotelError(publication.purpose, publication.hotelIds);
  if (issue) return issue;
  try {
    const url = new URL(publication.url);
    if (!["http:", "https:"].includes(url.protocol) || !url.hostname || url.username || url.password) throw new Error();
  } catch { return "Enter an HTTP(S) published-content URL."; }
  return !validDate(publication.actualDate) || publication.actualDate > today ? "Enter an actual publication date that is not in the future." : "";
}
const cleanPurpose = (purpose: Purpose): Purpose => ({ type: purpose.type, other: purpose.type === "other" ? purpose.other.trim() : "" });
const cleanPlan = (plan: Plan): Plan => ({ ...plan, title: plan.title.trim(), purpose: cleanPurpose(plan.purpose), hotelIds: [...new Set(plan.hotelIds)] });
export function claimProject(state: ContentState, draft: Draft, at = new Date().toISOString()): ContentState {
  if (state.projects.some((project) => project.id === draft.id)) return state;
  const issue = planError(draft);
  if (issue) throw new Error(issue);
  if (!previewPublishers.some((publisher) => publisher.id === draft.publisherId)) throw new Error("A valid publisher profile is required to start drafting.");
  const plan = cleanPlan(draft);
  const project: Project = { ...plan, id: draft.id, publisherId: draft.publisherId, claimedPurpose: { ...plan.purpose }, claimedHotelIds: [...plan.hotelIds], status: "claimed", history: [{ status: "claimed", at }] };
  return { ...state, drafts: state.drafts.filter((item) => item.id !== draft.id), projects: [...state.projects, project] };
}
// Retain the legacy storage contract, but commit selection and drafting in one
// write. No intermediate commitment is ever persisted for a new piece.
export function startDrafting(state: ContentState, draft: Draft, expectedDraft: Draft, at = new Date().toISOString()): ContentState {
  const existing = state.projects.find((item) => item.id === draft.id);
  if (existing) throw new Error("This piece has already moved on. Review the current piece before retrying.");
  const current = state.drafts.find((item) => item.id === draft.id);
  if (!current || JSON.stringify(current) !== JSON.stringify(expectedDraft)) throw new Error("This gathering piece changed or was removed in another tab. Your stale selection was not saved.");
  return transitionProject(claimProject(state, draft, at), draft.id, "in-progress", undefined, at);
}
export function editProject(state: ContentState, id: string, plan: Plan, expectedProject?: Project): ContentState {
  const project = state.projects.find((item) => item.id === id);
  if (!project || project.status === "finished") throw new Error("Only unfinished projects can be edited.");
  if (expectedProject && JSON.stringify(project) !== JSON.stringify(expectedProject)) {
    throw new Error("This project changed in another tab or since editing began. Close the editor and review the current plan before editing again. Your stale plan was not saved.");
  }
  const issue = planError(plan);
  if (issue) throw new Error(issue);
  const cleaned = cleanPlan(plan);
  return { ...state, projects: state.projects.map((item) => item.id === id ? { ...item, title: cleaned.title, purpose: cleaned.purpose, hotelIds: cleaned.hotelIds, expectedDate: cleaned.expectedDate } : item) };
}
export function transitionProject(state: ContentState, id: string, next: "in-progress" | "finished", publication?: Publication, at = new Date().toISOString(), expectedProject?: Project): ContentState {
  const project = state.projects.find((item) => item.id === id);
  if (expectedProject && JSON.stringify(project) !== JSON.stringify(expectedProject)) throw new Error("This piece changed since you began. Review the current plan before retrying; no stage change was saved.");
  if (!project || (next === "in-progress" ? project.status !== "claimed" : project.status !== "in-progress")) throw new Error("This status transition is unavailable.");
  if (next === "in-progress") {
    const issue = planError(project);
    if (issue) throw new Error(issue);
  }
  if (next === "finished") {
    if (!publication) throw new Error("Confirm publication details before marking as published.");
    const issue = publicationError(publication);
    if (issue) throw new Error(issue);
  }
  return { ...state, projects: state.projects.map((item) => item.id === id ? { ...item, status: next, history: [...item.history, { status: next, at }], ...(publication ? { publication: { ...publication, purpose: cleanPurpose(publication.purpose), hotelIds: [...new Set(publication.hotelIds)], url: publication.url.trim() } } : {}) } : item) };
}
export const isOverdue = (project: Project, today = localToday()) => project.status !== "finished" && project.expectedDate < today;

// Validate persisted objects before allowing any mutation; corrupted data is never overwritten.
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown): value is string => typeof value === "string";
function isPurpose(value: unknown, draft = false): value is Purpose {
  return object(value) && text(value.type) && text(value.other)
    && (draft && value.type === "" || contentTypes.some((item) => item.id === value.type))
    && (draft || !purposeError(value as Purpose));
}
function isIds(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((id) => text(id) && hotels.some((hotel) => hotel.id === id)) && new Set(value).size === value.length;
}
function isPlan(value: unknown, draft = false): boolean {
  return object(value) && text(value.title) && text(value.expectedDate) && isPurpose(value.purpose, draft) && isIds(value.hotelIds) && (draft || !planError(value as Plan));
}
function isProject(value: unknown): value is Project {
  if (!object(value) || !isPlan(value) || !text(value.id) || !value.id || !previewPublishers.some((p) => p.id === value.publisherId) || !isPurpose(value.claimedPurpose) || !isIds(value.claimedHotelIds) || hotelError(value.claimedPurpose, value.claimedHotelIds)) return false;
  const statuses = ["claimed", "in-progress", "finished"];
  const count = statuses.indexOf(String(value.status)) + 1;
  if (!count || !Array.isArray(value.history) || value.history.length !== count) return false;
  let previous = -Infinity;
  for (let i = 0; i < count; i++) {
    const event = value.history[i];
    if (!object(event) || event.status !== statuses[i] || !text(event.at) || !/^\d{4}-\d\d-\d\dT/.test(event.at)) return false;
    const time = Date.parse(event.at);
    if (!Number.isFinite(time) || time < previous) return false;
    previous = time;
  }
  if (value.status !== "finished") return value.publication === undefined;
  const pub = value.publication;
  return object(pub) && isPurpose(pub.purpose) && isIds(pub.hotelIds) && text(pub.url) && text(pub.actualDate) && !publicationError(pub as Publication);
}
export function decodeContent(raw: string): ContentState {
  const value: unknown = JSON.parse(raw);
  if (!object(value) || (value.version !== 1 && value.version !== 2) || !Array.isArray(value.projects) || !value.projects.every(isProject)
    || new Set(value.projects.map((p) => p.id)).size !== value.projects.length) throw new Error("Invalid content-project data.");
  const drafts: unknown = value.version === 1 ? value.draft === null ? [] : [value.draft] : value.drafts;
  if (!Array.isArray(drafts) || !drafts.every((draft) => object(draft) && isPlan(draft, true) && text(draft.id) && !!draft.id && text(draft.publisherId) && (draft.publisherId === "" || previewPublishers.some((p) => p.id === draft.publisherId)))
    || new Set(drafts.map((draft) => draft.id)).size !== drafts.length
    || drafts.some((draft) => (value.projects as Project[]).some((project) => project.id === draft.id))) throw new Error("Invalid content-project data.");
  return { version: 2, projects: value.projects, drafts: drafts as Draft[] };
}
export type ContentStore = { state: ContentState; error: string; blocked: boolean };
export function readContent(storage: Pick<Storage, "getItem">): ContentStore {
  let raw: string | null;
  try { raw = storage.getItem(contentStorageKey); }
  catch { return { state: emptyContent(), error: "Content storage is unavailable. Projects cannot be loaded or saved; changes are blocked.", blocked: true }; }
  try { return { state: raw ? decodeContent(raw) : emptyContent(), error: "", blocked: false }; }
  catch { return { state: emptyContent(), error: "Stored content-project data is invalid. It has not been overwritten. Restore valid browser data to continue.", blocked: true }; }
}

export type HotelHistory = {
  published: { projectId: string; title: string; type: string; date: string; url: string }[];
  active: { projectId: string; title: string }[];
};
export type CoverageHistory = { available: boolean; byHotel: Record<string, HotelHistory> };
export function publisherHotelHistory(store: ContentStore, publisherId: string | null): CoverageHistory {
  if (store.blocked || !previewPublishers.some((item) => item.id === publisherId)) return { available: false, byHotel: {} };
  const byHotel: Record<string, HotelHistory> = {};
  for (const project of store.state.projects) {
    if (project.publisherId !== publisherId) continue;
    if (project.status === "finished" && project.publication) {
      for (const id of project.publication.hotelIds) {
        (byHotel[id] ??= { published: [], active: [] }).published.push({
          projectId: project.id, title: contentTitle({ title: project.title, purpose: project.publication.purpose, hotelIds: project.publication.hotelIds }), type: purposeLabel(project.publication.purpose),
          date: project.publication.actualDate, url: project.publication.url,
        });
      }
    } else if (project.status !== "finished") {
      for (const id of project.hotelIds) {
        (byHotel[id] ??= { published: [], active: [] }).active.push({ projectId: project.id, title: contentTitle(project) });
      }
    }
  }
  for (const entry of Object.values(byHotel)) {
    entry.published.sort((a, b) => b.date.localeCompare(a.date) || a.projectId.localeCompare(b.projectId));
    entry.active.sort((a, b) => a.title.localeCompare(b.title) || a.projectId.localeCompare(b.projectId));
  }
  return { available: true, byHotel };
}
export function publicationDateLabel(date: string): string {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
}
export function coveredLabel(date: string, today = localToday()): string {
  const days = Math.max(0, Math.floor((Date.parse(`${today}T12:00:00Z`) - Date.parse(`${date}T12:00:00Z`)) / 86400000));
  if (days === 0) return "Covered today";
  if (days === 1) return "Covered yesterday";
  if (days < 7) return `Covered ${days} days ago`;
  if (days < 30) { const weeks = Math.floor(days / 7); return `Covered ${weeks} ${weeks === 1 ? "week" : "weeks"} ago`; }
  if (days < 365) { const months = Math.floor(days / 30); return `Covered ${months} ${months === 1 ? "month" : "months"} ago`; }
  const years = Math.floor(days / 365);
  return `Covered ${years} ${years === 1 ? "year" : "years"} ago`;
}
