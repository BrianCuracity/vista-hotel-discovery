import { localToday, previewPublishers, validDate } from "./contentModel.ts";
import { curatedOpportunities, publishingBrands } from "./curatedOpportunities.ts";

export type AwardArticle = {
  id: string;
  publisherId: string;
  brandId: string;
  opportunityIds: string[];
  awardedOn: string;
  windowStart: string;
  dueOn: string;
  status: "awarded" | "in-progress" | "published";
  opened: boolean;
  publication?: { url: string; recordedOn: string };
};
export type AwardState = { version: 1; articles: AwardArticle[] };
export type AwardScope = { publisherId: string; brandId: string };
export const awardStorageKey = "curacity-demo-award-articles-v1";
export const emptyAwards = (): AwardState => ({ version: 1, articles: [] });

export function addDays(date: string, days: number): string {
  if (!validDate(date)) throw new Error("The award date is invalid.");
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}
export const dateLabel = (date: string) => validDate(date)
  ? new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`))
  : "Date unavailable";
export function deadlineLabel(article: AwardArticle, today = localToday()): string {
  if (article.status === "published") return "Publication recorded";
  if (today > article.dueOn) return "Overdue";
  if (today === article.dueOn) return "Due today";
  return today < article.windowStart ? "Publication window upcoming" : "Publication window open";
}
function scopeError(scope: AwardScope): void {
  if (!previewPublishers.some(item => item.id === scope.publisherId) || !publishingBrands.some(item => item.id === scope.brandId))
    throw new Error("The publisher or publishing brand is unavailable. No award change was saved.");
}
function currentArticle(state: AwardState, expected: AwardArticle, scope: AwardScope): AwardArticle {
  scopeError(scope);
  const current = state.articles.find(item => item.id === expected.id);
  if (!current || current.publisherId !== scope.publisherId || current.brandId !== scope.brandId)
    throw new Error("This award is not available for the current publisher and brand.");
  if (JSON.stringify(current) !== JSON.stringify(expected))
    throw new Error("This award changed in another tab. Review the latest record before retrying.");
  return current;
}
export function simulateAward(state: AwardState, scope: AwardScope, opportunityId: string, interestedIds: string[], id: string, today = localToday()): AwardState {
  scopeError(scope);
  const opportunity = curatedOpportunities.find(item => item.id === opportunityId);
  const brand = publishingBrands.find(item => item.id === scope.brandId)!;
  if (!opportunity || !brand.topics.includes(opportunity.topicId) || !interestedIds.includes(opportunityId))
    throw new Error("Choose a hotel topic from this brand’s interested collection before simulating an award.");
  if (state.articles.some(item => item.id === id || item.publisherId === scope.publisherId && item.brandId === scope.brandId && item.opportunityIds.includes(opportunityId)))
    throw new Error("This hotel topic already has a demo award. Open its existing article instead.");
  const article: AwardArticle = {
    id, ...scope, opportunityIds: [opportunityId], awardedOn: today,
    windowStart: addDays(today, 14), dueOn: addDays(today, 21), status: "awarded", opened: false,
  };
  return { ...state, articles: [...state.articles, article] };
}
export function openAward(state: AwardState, expected: AwardArticle, scope: AwardScope): AwardState {
  const current = currentArticle(state, expected, scope);
  if (current.opened) return state;
  return { ...state, articles: state.articles.map(item => item.id === current.id ? { ...item, opened: true, status: "in-progress" } : item) };
}

// Validate public-address syntax, not existence, ownership, or article contents.
// No network request is made to the submitted article.
export function normalizeArticleUrl(input: string): string {
  let url: URL;
  try { url = new URL(input.trim()); } catch { throw new Error("Enter a valid public HTTP(S) article URL."); }
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  const privateName = /(^|\.)(localhost|local|internal|test|invalid|example|onion)$/.test(host);
  const ipv4 = /^\d+\.\d+\.\d+\.\d+$/.test(host) ? host.split(".").map(Number) : null;
  const privateIp = ipv4 && (ipv4[0] === 0 || ipv4[0] === 10 || ipv4[0] === 127 || ipv4[0] >= 224 ||
    ipv4[0] === 169 && ipv4[1] === 254 || ipv4[0] === 172 && ipv4[1] >= 16 && ipv4[1] <= 31 ||
    ipv4[0] === 192 && (ipv4[1] === 168 || ipv4[1] === 0 && [0, 2].includes(ipv4[2])) ||
    ipv4[0] === 198 && ([18, 19].includes(ipv4[1]) || ipv4[1] === 51 && ipv4[2] === 100) ||
    ipv4[0] === 203 && ipv4[1] === 0 && ipv4[2] === 113 ||
    ipv4[0] === 100 && ipv4[1] >= 64 && ipv4[1] <= 127);
  // Public IPv6 unicast is 2000::/3; mapped/local addresses are not public links.
  const ipv6 = host.startsWith("[");
  const publicV6 = /^\[[23][0-9a-f]{0,3}:/.test(host) && !host.startsWith("[2001:db8:");
  const validHost = host.length <= 253 && host.includes(".") && host.split(".").every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label));
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || !host ||
    privateName || privateIp || (ipv6 ? !publicV6 : !validHost))
    throw new Error("Enter a public HTTP(S) article URL, not a local, private, or credential-bearing address.");
  url.hostname = host;
  url.hash = "";
  return url.href;
}
export function articleUrlKey(input: string): string {
  const url = new URL(normalizeArticleUrl(input));
  // Treat HTTP/HTTPS, www, trailing slash and tracking parameters as the same article.
  url.protocol = "https:";
  url.hostname = url.hostname.replace(/^www\./, "");
  url.pathname = url.pathname.replace(/\/+$/, "") || "/";
  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_|fbclid$|gclid$)/i.test(key)) url.searchParams.delete(key);
  }
  url.searchParams.sort();
  return url.href;
}
export function completeAward(state: AwardState, expected: AwardArticle, scope: AwardScope, input: string, legacyUrls: string[] = [], today = localToday()): AwardState {
  const current = currentArticle(state, expected, scope);
  if (current.status === "published") throw new Error("Publication is already recorded for this article. No duplicate deliverable was created.");
  const url = normalizeArticleUrl(input);
  const key = articleUrlKey(url);
  const alreadyUsed = [...state.articles.filter(item => item.publisherId === scope.publisherId && item.publication).map(item => item.publication!.url), ...legacyUrls]
    .some(value => { try { return articleUrlKey(value) === key; } catch { return false; } });
  if (alreadyUsed) throw new Error("This article URL is already recorded for this publisher. No second deliverable was created. Combining independent awards is deferred until its policy is agreed.");
  if (!validDate(today) || today < current.awardedOn) throw new Error("The recording date cannot precede the award date.");
  return { ...state, articles: state.articles.map(item => item.id === current.id
    ? { ...item, status: "published", opened: true, publication: { url, recordedOn: today } } : item) };
}

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
export function decodeAwards(raw: string): AwardState {
  const state: unknown = JSON.parse(raw);
  if (!object(state) || state.version !== 1 || !Array.isArray(state.articles)) throw new Error("Invalid demo award data.");
  const ids = new Set<string>();
  const pairs = new Set<string>();
  const urls = new Set<string>();
  for (const item of state.articles) {
    if (!object(item) || typeof item.id !== "string" || !item.id || ids.has(item.id) ||
      typeof item.publisherId !== "string" || typeof item.brandId !== "string" ||
      !Array.isArray(item.opportunityIds) || item.opportunityIds.length !== 1 || typeof item.opportunityIds[0] !== "string" ||
      typeof item.awardedOn !== "string" || typeof item.windowStart !== "string" || typeof item.dueOn !== "string" ||
      !validDate(item.awardedOn) || item.windowStart !== addDays(item.awardedOn, 14) || item.dueOn !== addDays(item.awardedOn, 21) ||
      !["awarded", "in-progress", "published"].includes(String(item.status)) || typeof item.opened !== "boolean" ||
      (item.status === "awarded" ? item.opened : !item.opened)) throw new Error("Invalid demo award data.");
    scopeError(item as AwardScope);
    const opportunityId = item.opportunityIds[0];
    const opportunity = curatedOpportunities.find(op => op.id === opportunityId);
    if (!opportunity || !publishingBrands.find(brand => brand.id === item.brandId)!.topics.includes(opportunity.topicId)) throw new Error("Invalid demo award data.");
    const pair = `${item.publisherId}|${item.brandId}|${opportunity.id}`;
    if (pairs.has(pair)) throw new Error("Duplicate demo award data.");
    pairs.add(pair); ids.add(item.id);
    if (item.status === "published") {
      const pub = item.publication;
      if (!object(pub) || typeof pub.url !== "string" || typeof pub.recordedOn !== "string" || !validDate(pub.recordedOn) || pub.recordedOn < item.awardedOn)
        throw new Error("Invalid article publication data.");
      const key = `${item.publisherId}|${articleUrlKey(pub.url)}`;
      if (urls.has(key)) throw new Error("Duplicate article publication data.");
      urls.add(key);
    } else if (item.publication !== undefined) throw new Error("Unpublished award has publication data.");
  }
  return state as AwardState;
}
export function readAwards(storage: Pick<Storage, "getItem">): { state: AwardState; blocked: boolean; error: string } {
  try {
    const raw = storage.getItem(awardStorageKey);
    return { state: raw === null ? emptyAwards() : decodeAwards(raw), blocked: false, error: "" };
  } catch {
    return { state: emptyAwards(), blocked: true, error: "Demo award storage could not be read. Existing data has not been overwritten; award changes are blocked." };
  }
}
