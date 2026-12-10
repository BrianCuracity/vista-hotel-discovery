import test from "node:test";
import assert from "node:assert/strict";
import { initialPlanning, type Slot } from "./planningModel.ts";
import type { AdminArticle } from "./adminArticleProjection.ts";
import { inPortfolioStage, portfolioHotels, portfolioMatches, publisherPortfolio } from "./publisherPortfolioModel.ts";

const now = new Date("2026-11-04T17:00:00Z");
const slot = (id: string, extra: Partial<Slot> = {}): Slot => ({
  id, hotelId: "mercer-house", periodId: "annual", planningMonth: "2026-11", target: "",
  topicId: "fine-dining", recipients: ["luxury-columnist", "table-notebook"], status: "visible",
  interestBy: "2026-11-16", ...extra,
});
const row = (extra: Partial<AdminArticle> = {}): AdminArticle => ({
  key: "award:one", id: "one", source: "award", hotelId: "mercer-house", hotel: "The Mercer House",
  topic: "Fine Dining", topicId: "fine-dining", publisher: "Luxury Columnist", publisherId: "luxury-columnist",
  dueDate: "2026-11-03", published: false, planningEligible: true, original: null, ...extra,
});
test("current eligible publishers see distinct hotel-topic offers; interest moves only its publisher", () => {
  const state = { ...initialPlanning(), slots: [slot("one", {
    offers: [{ topicId: "fine-dining", recipients: ["luxury-columnist", "table-notebook"] }, { topicId: "architecture", recipients: ["design-dispatch"] }],
    interests: [{ brandId: "luxury-columnist", topicId: "fine-dining", proposedDate: "2026-11-20", expressedAt: now.toISOString() }],
  })] };
  const before = JSON.stringify(state);
  const { opportunities } = publisherPortfolio(state, [], [], [], now);
  assert.equal(opportunities.length, 2);
  const fineDining = opportunities.find(o => o.topic === "Fine Dining")!;
  assert.ok(inPortfolioStage(fineDining, "luxury-columnist", "interested"));
  assert.equal(inPortfolioStage(fineDining, "luxury-columnist", "visible"), false);
  assert.ok(inPortfolioStage(fineDining, "table-notebook", "visible"));
  assert.ok(portfolioMatches(fineDining, "Available", "2026-11-04", "table-notebook"));
  assert.equal(portfolioMatches(fineDining, "Available", "2026-11-04", "luxury-columnist"), false);
  assert.equal(JSON.stringify(state), before);
});
test("assignment closes sibling topics and keeps only the responsible publisher and planned month", () => {
  const state = { ...initialPlanning(), slots: [slot("one", {
    offers: [{ topicId: "fine-dining", recipients: ["luxury-columnist"] }, { topicId: "architecture", recipients: ["design-dispatch"] }],
  })] };
  const data = publisherPortfolio(state, [], [row({ slotId: "one", dueDate: "2026-12-01" })], [], now);
  assert.equal(data.opportunities.length, 1);
  const opportunity = data.opportunities[0];
  assert.equal(opportunity.month, "2026-11");
  assert.ok(inPortfolioStage(opportunity, "luxury-columnist", "assigned"));
  assert.equal(inPortfolioStage(opportunity, "design-dispatch", "visible"), false);
});
test("withdrawn, retired and future offers never masquerade as marketplace access", () => {
  const state = { ...initialPlanning(), slots: [
    slot("withdrawn", { status: "withdrawn" }), slot("future", { planningMonth: "2027-06" }),
    slot("retired"),
  ] };
  state.definitions = state.definitions.map(d => d.id === "fine-dining" ? { ...d, retired: true } : d);
  const { opportunities } = publisherPortfolio(state, [], [], [], now);
  assert.equal(opportunities.length, 2);
  assert.ok(opportunities.every(o => o.status === "Unassigned" && !o.visible.length));
});
test("unlinked and undated articles survive; overdue excludes published and today's commitments", () => {
  const data = publisherPortfolio(initialPlanning(), [], [
    row(), row({ key: "published", published: true, publisherId: "old-brand", publisher: "Historical Publisher" }),
    row({ key: "today", dueDate: "2026-11-04" }), row({ key: "undated", dueDate: undefined }),
  ], [], now);
  assert.equal(data.opportunities.length, 4);
  assert.equal(data.opportunities.filter(o => portfolioMatches(o, "Overdue", data.today)).length, 1);
  assert.equal(data.opportunities.find(o => o.id === "undated")?.month, "");
  assert.ok(data.publishers.some(p => p.name === "Historical Publisher"));
});
test("a large recipient pool does not multiply unique opportunity records", () => {
  const state = { ...initialPlanning(), slots: Array.from({ length: 55 }, (_, i) => slot(`slot-${i}`)) };
  const { opportunities } = publisherPortfolio(state, [], [], [], now);
  assert.equal(opportunities.length, 55);
  assert.equal(opportunities.filter(o => inPortfolioStage(o, "luxury-columnist", "visible")).length, 55);
  assert.equal(opportunities.filter(o => inPortfolioStage(o, "table-notebook", "visible")).length, 55);
});
test("eligible is a recorded pre-visibility match, not unmatched work or marketplace access", () => {
  const state = { ...initialPlanning(), slots: [
    slot("draft", { status: "draft" }),
    slot("future", { planningMonth: "2027-06" }),
    slot("unmatched", { status: "draft", recipients: [] }),
    slot("visible"),
    slot("withdrawn", { status: "withdrawn" }),
  ] };
  const { opportunities, today } = publisherPortfolio(state, [], [], [], now);
  const eligible = opportunities.filter(o => portfolioMatches(o, "Eligible", today, "luxury-columnist"));
  assert.equal(eligible.length, 2);
  assert.ok(eligible.every(o => !inPortfolioStage(o, "luxury-columnist", "visible")));
  assert.equal(opportunities.find(o => o.id === "unmatched:fine-dining")?.status, "Unassigned");
  assert.equal(opportunities.find(o => o.id === "visible:fine-dining")?.eligible.length, 0);
  assert.equal(opportunities.some(o => o.id.startsWith("withdrawn:")), false);
  assert.equal(opportunities.filter(o => portfolioMatches(o, "Eligible", today, "design-dispatch")).length, 0);
});
test("retired topics and assigned sibling offers cannot remain eligible", () => {
  const state = { ...initialPlanning(), slots: [slot("retired", { status: "draft" }), slot("assigned", { status: "draft" })] };
  state.definitions = state.definitions.map(d => d.id === "fine-dining" ? { ...d, retired: true } : d);
  const { opportunities } = publisherPortfolio(state, [], [row({ slotId: "assigned" })], [], now);
  assert.ok(opportunities.every(o => !o.eligible.length));
});
test("hotel counts collapse topics and months without merging different hotel IDs", () => {
  const state = { ...initialPlanning(), slots: [
    slot("one", { offers: [
      { topicId: "fine-dining", recipients: ["luxury-columnist"] },
      { topicId: "architecture", recipients: ["luxury-columnist"] },
    ] }),
    slot("two", { planningMonth: "2026-12" }),
  ] };
  const { opportunities } = publisherPortfolio(state, [], [], [], now);
  const hotels = portfolioHotels(opportunities);
  assert.equal(hotels.length, 1);
  assert.deepEqual(hotels[0].topics.sort(), [...new Set(opportunities.map(o => o.topic))].sort());
  assert.equal(portfolioHotels([...opportunities, { ...opportunities[0], hotelId: "different-property" }]).length, 2);
  assert.equal(portfolioHotels([]).length, 0);
  assert.equal(portfolioHotels(opportunities.filter(o => inPortfolioStage(o, "luxury-columnist", "visible"))).length, 1);
  assert.equal(portfolioHotels(opportunities.filter(o => o.month === "2026-12")).length, 1);
});
