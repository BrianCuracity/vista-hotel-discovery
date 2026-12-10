import test from "node:test";
import assert from "node:assert/strict";
import { activationView, marketplaceReservations, marketplaceTopicRows } from "./activationWorkspaceModel.ts";
import { initialPlanning, type PlanningState, type Slot } from "./planningModel.ts";
import { awardOpportunity, correctPublicationUrl, emptyAwards, recordPublication } from "./awardedActivationModel.ts";
import { planningOpportunity } from "./planningOpportunities.ts";
import { decodeMissionControl, emptyMissionControl, recordContentUpdate, extendActivationDeadline } from "./missionControlModel.ts";
import { adminArticles } from "./adminArticleProjection.ts";

const now = new Date("2026-11-04T15:00:00Z");
function fixture(): PlanningState {
  const slot: Slot = { id: "shared-slot", hotelId: "mercer-house", periodId: "annual", planningMonth: "2026-11",
    target: "", topicId: "fine-dining", recipients: ["luxury-columnist"], interestBy: "2026-11-16",
    status: "visible", allocation: "base", offers: [
      { topicId: "fine-dining", recipients: ["luxury-columnist", "table-notebook"] },
      { topicId: "architecture", recipients: ["design-dispatch"] },
    ] };
  return { ...initialPlanning(), periods: [{ id: "annual", hotelId: "mercer-house", start: "2026-01-01", end: "2026-12-31", tier: "Select", bonuses: [], history: [] }], slots: [slot] };
}
test("default and bookmarked sections project to the correct activation view", () => {
  for (const [url, expected] of [["", "overview"], ["view=overview", "overview"], ["section=annual", "plan"], ["section=upcoming", "marketplace"],
    ["section=activations", "ledger"], ["activation=award:x", "ledger"], ["section=activations&view=plan", "plan"],
    ["section=publishers", "publishers"], ["section=publishers&view=overview", "publishers"], ["section=activations&view=publishers", "publishers"]]) {
    assert.equal(activationView(new URLSearchParams(url)), expected);
  }
});
test("marketplace expands topics into separate rows with topic-specific recipients, without changing reservations", () => {
  const planning = fixture();
  const before = JSON.stringify(planning);
  const records = marketplaceTopicRows(marketplaceReservations(planning, [], now));
  assert.equal(records.length, 2);
  assert.deepEqual(records.map(r => r.topicId), ["fine-dining", "architecture"]);
  assert.deepEqual(records[1].recipients, ["design-dispatch"]);
  assert.equal(new Set(records.map(r => r.key)).size, 2);
  assert.ok(records.every(r => r.slot.id === "shared-slot"));
  assert.equal(JSON.stringify(planning), before);
  const opportunity = planningOpportunity(planning, planning.slots[0])!;
  const award = awardOpportunity(emptyAwards(), "luxury-columnist", opportunity.id, now.toISOString(), "one", opportunity, "2026-11-25");
  const claimed = marketplaceTopicRows(marketplaceReservations(planning, award.articles, now));
  assert.equal(claimed.length, 1);
  assert.equal(claimed[0].topicId, "fine-dining");
  assert.deepEqual(claimed[0].recipients, ["luxury-columnist"]);
});
test("one reservation exposes multiple offers, closes siblings after claim, and leaves marketplace after publication", () => {
  const planning = fixture();
  const before = JSON.stringify(planning);
  const open = marketplaceReservations(planning, [], now);
  assert.equal(open.length, 1);
  assert.equal(open[0].offers.length, 2);
  assert.equal(marketplaceReservations(planning, [], new Date("2026-12-01")).length, 0);
  const opportunity = planningOpportunity(planning, planning.slots[0])!;
  const award = awardOpportunity(emptyAwards(), "luxury-columnist", opportunity.id, now.toISOString(), "one", opportunity, "2026-11-25");
  const claimed = marketplaceReservations(planning, award.articles, now);
  assert.equal(claimed.length, 1);
  assert.equal(claimed[0].status, "Assigned");
  assert.equal(claimed[0].award?.id, "one");
  const published = recordPublication(award, "luxury-columnist", "one", "https://publisher.com/article", now.toISOString(), "2026-11-03");
  assert.equal(marketplaceReservations(planning, published.articles, now).length, 0);
  assert.equal(JSON.stringify(planning), before);
});
test("bonus reservations stay independent of their offered topics", () => {
  const planning = fixture();
  planning.slots.push({ ...planning.slots[0], id: "bonus", allocation: "bonus", bonusId: "grant" });
  const projected = marketplaceReservations(planning, [], now);
  assert.equal(projected.length, 2);
  assert.equal(projected.filter(r => r.slot.allocation === "bonus").length, 1);
});
test("Last content update is optional, explicitly recorded and independent of original publication or URL correction", () => {
  const planning = fixture();
  const opportunity = planningOpportunity(planning, planning.slots[0])!;
  const award = awardOpportunity(emptyAwards(), "luxury-columnist", opportunity.id, now.toISOString(), "one", opportunity, "2026-11-25");
  const published = recordPublication(award, "luxury-columnist", "one", "https://publisher.com/article", now.toISOString(), "2026-11-02");
  const before = JSON.stringify(published);
  const management = recordContentUpdate(emptyMissionControl(), "award:one", "2026-11-03", true, "2026-11-02", now.toISOString());
  assert.equal(decodeMissionControl(JSON.stringify(management)).overrides["award:one"].lastContentUpdate, "2026-11-03");
  assert.equal(JSON.stringify(published), before);
  const corrected = correctPublicationUrl(published, "luxury-columnist", "one", "https://publisher.com/corrected");
  assert.equal(corrected.articles[0].publication?.launchDate, "2026-11-02");
  assert.equal(management.overrides["award:one"].lastContentUpdate, "2026-11-03");
  assert.equal(decodeMissionControl('{"version":1,"overrides":{"award:old":{"history":[]}}}').overrides["award:old"].lastContentUpdate, undefined);
  for (const date of ["2026-02-30", "2026-11-01", "2027-01-01"]) {
    assert.throws(() => recordContentUpdate(management, "award:one", date, true, "2026-11-02", now.toISOString()));
  }
  assert.throws(() => recordContentUpdate(management, "award:one", "2026-11-03", false, undefined, now.toISOString()), /published/);
  assert.throws(() => decodeMissionControl('{"version":1,"overrides":{"award:x":{"history":[],"lastContentUpdate":"bad"}}}'));
});
test("article projection retains saved identity, dates, URL and overrides without inventing claims from drafts", () => {
  const planning = fixture();
  const opportunity = planningOpportunity(planning, planning.slots[0])!;
  const award = awardOpportunity(emptyAwards(), "luxury-columnist", opportunity.id, now.toISOString(), "one", opportunity, "2026-11-25");
  const management = extendActivationDeadline(emptyMissionControl(), "award:one", "2026-11-25", "2026-12-01", false, now.toISOString());
  const content = { version: 2 as const, projects: [], drafts: [{ id: "idea", publisherId: "", title: "", purpose: { type: "" as const, other: "" }, hotelIds: [], expectedDate: "" }] };
  const rows = adminArticles(award.articles, content, management);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].key, "award:one");
  assert.equal(rows[0].slotId, "shared-slot");
  assert.equal(rows[0].dueDate, "2026-12-01");
  assert.equal(rows[0].actualDate, undefined);
});
