import { test, expect, type Page } from "@playwright/test";
import { chooseOption } from "./helpers/picklist";

const key = "curacity-mission-planning-v1";
const awardKey = "curacity-awarded-activations-v1";
const p = { id: "p", hotelId: "mercer-house", start: "2026-07-01", end: "2027-06-30", tier: "Select", bonuses: [], history: [], reservationsInitialized: true };
const slot = (id: string, patch = {}) => ({ id, periodId: "p", hotelId: "mercer-house", target: "2026-11-20", interestBy: "2026-11-10", topicId: "fine-dining", recipients: ["open-air-journal"], status: "draft", allocation: "base", ...patch });
const award = (id: string, published = false) => ({
  id: `award-${id}`, brandId: "open-air-journal", opportunityId: `mercer-house:fine-dining:${id}`,
  awardedAt: "2026-11-01T00:00:00Z", status: published ? "published" : "in-progress",
  supportingHotelIds: [], publicationWindow: "2026-11-20", publicationStart: "2026-11-20", publicationEnd: "2026-11-20",
  ...(published ? { publication: { url: `https://publisher.com/${id}`, recordedAt: "2026-11-21T00:00:00Z" } } : {}),
  opportunitySnapshot: {
    id: `mercer-house:fine-dining:${id}`, plannedSlotId: id, hotel: "The Mercer House", city: "New York City", region: "New York",
    type: "Planned hotel topic", topicId: "fine-dining", topic: "Fine Dining", image: "", standout: "Fixture",
    source: { title: "Staff plan", url: "", checkedOn: "", evidence: "Not verified" },
    claimBy: "2026-11-10", publication: "2026-11-20", publicationStart: "2026-11-20", publicationEnd: "2026-11-20",
  },
});
async function seed(page: Page, slots: unknown[] = [], periods: unknown[] = [p], awards: unknown[] = []) {
  await page.goto("/mission-control?section=annual");
  await page.evaluate(({ key, awardKey, slots, periods, awards }) => {
    localStorage.setItem(key, JSON.stringify({ version: 1, revision: 1, hotelSetupVersion: 1, periods, slots, definitions: [
      { id: "fine-dining", kind: "topic", name: "Fine Dining", description: "", relatedIds: [], retired: false, source: "Existing discovery topic" },
      ...[["architecture", "Architecture & Design"], ["wellness", "Wellness & Spa"], ["boutique", "Boutique Hotels"]].map(([id, name]) => ({ id, name, kind: "topic", description: "", relatedIds: [], retired: false, source: "Existing discovery topic" })),
    ] }));
    localStorage.setItem(awardKey, JSON.stringify({ version: 1, articles: awards }));
  }, { key, awardKey, slots, periods, awards });
  await page.reload();
  await page.getByLabel("From month", { exact: true }).fill("2026-01");
  await page.getByLabel("Through month", { exact: true }).fill("2026-12");
}

test("topics show honest metrics and different suggestions; six-plus manual recipients survive reopening", async ({ page }) => {
  page.on("dialog", d => d.accept());
  await seed(page, [slot("existing")]);
  await cell(page, "Nov", 1).click();
  const dialog = panel(page);
  await expect(dialog.locator(".tpc")).toHaveCount(1);
  await expect(dialog.getByText("Cell overview", { exact: true })).toHaveCount(0);
  await expect(dialog.getByText("existing", { exact: true })).toHaveCount(0);
  await expect(dialog.getByLabel("4th of 10")).toBeVisible();
  await expect(dialog.getByLabel("13% recommendation rate")).toBeVisible();
  const dining = dialog.getByRole("region", { name: "Fine Dining", exact: true });
  for (const id of ["luxury-columnist", "table-notebook", "design-dispatch", "city-weekender", "slow-stays", "wellness-notes"]) {
    await chooseOption(dining.getByRole("combobox"), id);
    await dining.getByRole("button", { name: "Add", exact: true }).click();
  }
  await dialog.getByRole("button", { name: "Save article plan", exact: true }).click();
  await expect(dialog.locator(".aam-selected-article")).toContainText("Fine Dining");
  expect((await stored(page)).slots[0].recipients).toHaveLength(7);
  await page.reload();
  await expect(panel(page)).toBeVisible();
  await expect(dining.locator("li")).toHaveCount(7);
  await dialog.getByLabel("Select Architecture & Design", { exact: true }).check();
  await expect(dialog.getByRole("region", { name: "Architecture & Design", exact: true }).locator("li")).toHaveCount(3);
  await expect(dialog.getByRole("region", { name: "Architecture & Design", exact: true }).getByText("Performing well", { exact: true })).toBeVisible();
  await expect(dialog.locator(".tpc-card").last()).toHaveClass(/is-well/);
  await dialog.getByLabel("Select Wellness & Spa", { exact: true }).check();
  await expect(dialog.getByRole("region", { name: "Wellness & Spa", exact: true }).locator(".tpc-rank")).not.toContainText("Unavailable");
  await expect(dialog.getByRole("region", { name: "Wellness & Spa", exact: true }).locator(".tpc-rate")).toContainText("%");
  await dialog.getByRole("button", { name: "Save article plan", exact: true }).click();
  const saved = (await stored(page)).slots[0];
  expect(saved.topicId).toBe("fine-dining");
  expect(saved.recipients).toHaveLength(7);
  expect(saved.offers.find((o: { topicId: string }) => o.topicId === "wellness").recipients).toHaveLength(3);
  expect(saved.offers).toHaveLength(3);
  expect(saved.status).toBe("draft");
  expect(saved.target).toBe("");
  expect(saved.planningMonth).toBe("2026-11");
});

test("month migration is additive and denied migration does not overwrite legacy records", async ({ page }) => {
  await seed(page, [slot("legacy")]);
  const migrated = (await stored(page)).slots[0];
  expect(migrated.target).toBe("");
  expect(migrated.legacyTarget).toBe("2026-11-20");
  expect(migrated.history).toHaveLength(1);
  await page.reload();
  expect((await stored(page)).slots[0].history).toHaveLength(1);
  await page.evaluate(({ key, legacy }) => {
    const state = JSON.parse(localStorage.getItem(key)!);
    state.slots = [legacy]; localStorage.setItem(key, JSON.stringify(state));
  }, { key, legacy: slot("denied") });
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key === "curacity-mission-planning-v1") throw new DOMException("Denied", "QuotaExceededError");
      original.call(this, key, value);
    };
  });
  await page.reload();
  expect((await stored(page)).slots[0].target).toBe("2026-11-20");
  expect((await stored(page)).slots[0].planningMonth).toBeUndefined();
  await expect(page.getByText("Planning storage is unavailable.", { exact: false })).toBeVisible();
});

test("historical publisher interest is not converted and staff award step is absent", async ({ page }) => {
  page.on("dialog", d => d.accept());
  await seed(page, [slot("offer", { status: "visible" })]);
  await page.evaluate(() => localStorage.setItem("curacity-curated-interest-v1", JSON.stringify({
    version: 2, interests: { "open-air-journal": ["mercer-house:fine-dining:offer"] },
    proposals: { "open-air-journal": { "mercer-house:fine-dining:offer": { startDate: "2026-11-15", endDate: "2026-11-20" } } },
  })));
  await page.goto("/mission-control?section=upcoming");
  await expect(page.getByRole("button", { name: "Award article", exact: true })).toHaveCount(0);
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).articles, awardKey)).toHaveLength(0);
  expect((await stored(page)).slots[0].target).toBe("");
  await page.locator(".aw-table tbody").getByRole("button", { name: "The Mercer House" }).click();
  await expect(panel(page).locator(".tpc")).toBeVisible();
});

test("partial boundary month requires explicit annual allocation and missing configuration stays empty", async ({ page }) => {
  await seed(page, [], [{ ...p, start: "2026-07-15", end: "2027-07-14" }]);
  await cell(page, "Jul", 0).click();
  await panel(page).getByRole("button", { name: "Plan an article" }).click();
  await expect(panel(page).getByRole("button", { name: "Save article plan", exact: true })).toBeDisabled();
  await panel(page).getByRole("checkbox", { name: /Confirm this boundary month/ }).check();
  await panel(page).getByRole("button", { name: "Save article plan", exact: true }).click();
  expect((await stored(page)).slots[0].boundaryConfirmed).toBe(true);
  expect((await stored(page)).slots[0].target).toBe("");
  await page.keyboard.press("Escape");
  await seed(page, [], [{ ...p, hotelId: "aman-new-york" }]);
  await page.getByRole("cell", { name: "Aman New York, Nov 2026, 0 activations", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Plan an article" }).click();
  await expect(page.getByText("No topics are configured for this hotel.", { exact: true })).toBeVisible();
  await expect(page.locator(".tpc-card")).toHaveCount(0);
});
const cell = (page: Page, month = "Nov", count = 0) => page.getByRole("cell", { name: `The Mercer House, ${month} 2026, ${count} activation${count === 1 ? "" : "s"}`, exact: true });
const panel = (page: Page) => page.getByRole("dialog", { name: "The Mercer House" });
const stored = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), key);

test("all statuses and bonuses remain identifiable in one selected cell; withdrawn awards do not downgrade", async ({ page }) => {
  const bonuses = [{ id: "b", amount: 1, reason: "Launch", at: "2026-07-01T00:00:00Z" }];
  await seed(page, [slot("draft"), slot("matched", { status: "visible" }), slot("committed", { status: "withdrawn" }),
    slot("published", { status: "withdrawn", allocation: "bonus", bonusId: "b" }), slot("cancelled", { status: "withdrawn" })],
  [{ ...p, bonuses }], [award("committed"), award("published", true)]);
  const target = cell(page, "Nov", 5);
  await expect(target.locator(".aam-slot-chip")).toHaveCount(5);
  await expect(target.getByLabel("5 activations in this month")).toBeVisible();
  await target.focus();
  await page.keyboard.press("Enter");
  const dialog = panel(page);
  await expect(dialog.locator(".aam-month-item")).toHaveCount(5);
  for (const status of ["Unassigned", "Available to publishers", "Claimed", "Published"]) await expect(dialog.locator(".aam-month-item").filter({ hasText: status }).first()).toBeVisible();
  await expect(dialog.locator(".aam-month-item.bonus")).toContainText("Published");
  await dialog.locator(".aam-month-item").nth(3).click();
  await expect(dialog.locator(".aam-delivery")).toContainText("Open Air Journal");
  await expect(dialog.locator(".aam-delivery a")).toHaveAttribute("href", "https://publisher.com/published");
  await page.keyboard.press("Escape");
  await expect(target).toBeFocused();
  await expect(page.locator(".aam-cell-selected")).toHaveCount(0);
});

test("empty and occupied cells create normal slots, reschedule with notes, and reload without changing identity", async ({ page }) => {
  await seed(page);
  await cell(page).click();
  await panel(page).getByRole("button", { name: "Plan an article", exact: true }).click();
  await panel(page).getByLabel("Select Fine Dining", { exact: true }).check();
  await panel(page).getByLabel("Staff notes").fill("Editorial schedule note");
  await panel(page).getByRole("button", { name: "Save article plan", exact: true }).click();
  const state = await stored(page);
  await expect(panel(page).locator(".aam-selected-article")).toContainText("Fine Dining");
  expect(state.slots).toHaveLength(1);
  expect(state.slots[0].allocation).toBe("base");
  await page.keyboard.press("Escape");
  await cell(page, "Nov", 1).locator(".aam-slot-chip").click();
  await panel(page).getByLabel("Planning month", { exact: true }).fill("2026-12");
  await panel(page).getByRole("button", { name: "Save article plan", exact: true }).click();
  await page.reload();
  expect((await stored(page)).slots[0].id).toBe(state.slots[0].id);
  await expect(cell(page, "Dec", 1).locator(".aam-slot-chip")).toHaveCount(1);
  await expect(panel(page).getByLabel("Staff notes")).toHaveValue("Editorial schedule note");
});

test("explicit bonus creation and removal update both allotment and scheduling, retaining history", async ({ page }) => {
  page.on("dialog", d => d.accept());
  await seed(page);
  await page.getByRole("button", { name: "Add bonus article", exact: true }).click();
  const bonusDialog = page.getByRole("dialog", { name: "Add bonus article", exact: true });
  await chooseOption(bonusDialog.getByLabel("Hotel", { exact: true }), "mercer-house");
  await bonusDialog.getByLabel("Delivery month", { exact: true }).fill("2026-11");
  await bonusDialog.getByLabel("Bonus reason").fill("Launch coverage");
  await bonusDialog.getByRole("button", { name: "Add bonus article", exact: true }).click();
  let state = await stored(page);
  expect(state.periods[0].bonuses[0].amount).toBe(1);
  expect(state.slots[0].bonusId).toBe(state.periods[0].bonuses[0].id);
  await page.keyboard.press("Escape");
  await cell(page, "Nov", 1).locator(".aam-slot-chip").click();
  await panel(page).getByRole("button", { name: "Cancel", exact: true }).click();
  await panel(page).getByText("More actions", { exact: true }).click();
  await panel(page).getByRole("button", { name: "Cancel planned article" }).click();
  state = await stored(page);
  expect(state.slots[0].status).toBe("withdrawn");
  expect(state.periods[0].bonuses[0].retired).toBe(true);
  expect(state.periods[0].history).toHaveLength(2);
});

test("historical awarded legacy bonuses can be explicitly reviewed without removing the award", async ({ page }) => {
  page.on("dialog", d => d.accept());
  await seed(page, [slot("legacy", { allocation: undefined })], [{ ...p, bonuses: [{ amount: 1, reason: "Legacy grant", at: "2026-07-01T00:00:00Z" }] }], [award("legacy")]);
  await cell(page, "Nov", 1).locator(".aam-slot-chip").click();
  await panel(page).getByText("Review historical entitlement", { exact: true }).click();
  await chooseOption(panel(page).getByLabel("Bonus grant", { exact: true }), "legacy:0");
  expect((await stored(page)).slots[0].bonusId).toBe("legacy:0");
  await expect(panel(page).getByRole("button", { name: "Cancel planned article" })).toHaveCount(0);
  const awards = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), awardKey);
  expect(awards.articles[0].id).toBe("award-legacy");
  expect(awards.articles[0].publicationEnd).toBe("2026-11-20");
});

test("stale edits and failed saves preserve the original schedule and unsaved notes", async ({ page }) => {
  await seed(page, [slot("existing")]);
  await cell(page, "Nov", 1).locator(".aam-slot-chip").click();
  await panel(page).getByLabel("Staff notes").fill("Unsaved notes");
  await page.evaluate(key => {
    const data = JSON.parse(localStorage.getItem(key)!);
    data.revision++; data.slots[0].notes = "Other editor";
    localStorage.setItem(key, JSON.stringify(data));
  }, key);
  await panel(page).getByRole("button", { name: "Save article plan", exact: true }).click();
  await expect(panel(page).getByLabel("Staff notes")).toHaveValue("Unsaved notes");
  expect((await stored(page)).slots[0].notes).toBe("Other editor");
  await expect(page.getByRole("alert").filter({ hasText: "Planning data changed" }).first()).toBeAttached();
  await page.keyboard.press("Escape");
  await cell(page, "Nov", 1).locator(".aam-slot-chip").click();
  await panel(page).getByLabel("Staff notes").fill("Denied note");
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException("Denied", "QuotaExceededError"); }; });
  await panel(page).getByRole("button", { name: "Save article plan", exact: true }).click();
  await expect(panel(page).getByLabel("Staff notes")).toHaveValue("Denied note");
  expect((await stored(page)).slots[0].notes).toBe("Other editor");
});

test("an award recorded after opening a bonus panel prevents stale removal", async ({ page }) => {
  page.on("dialog", d => d.accept());
  await seed(page, [slot("bonus", { allocation: "bonus", bonusId: "grant" })], [{
    ...p, bonuses: [{ id: "grant", amount: 1, reason: "Launch", at: "2026-07-01T00:00:00Z" }],
  }]);
  await cell(page, "Nov", 1).locator(".aam-slot-chip").click();
  await page.evaluate(({ awardKey, record }) => localStorage.setItem(awardKey, JSON.stringify({ version: 1, articles: [record] })), { awardKey, record: award("bonus") });
  await panel(page).getByRole("button", { name: "Cancel", exact: true }).click();
  await panel(page).getByText("More actions", { exact: true }).click();
  await panel(page).getByRole("button", { name: "Cancel planned article" }).click();
  await expect(panel(page).getByRole("alert").filter({ hasText: "Awards changed" })).toBeVisible();
  expect((await stored(page)).slots[0].status).toBe("draft");
  expect((await stored(page)).periods[0].bonuses[0].retired).toBeUndefined();
});

test("month totals include bonuses and cross-year schedules, without creating a second annual ledger", async ({ page }) => {
  await seed(page, [slot("normal"), slot("cancelled", { status: "withdrawn" }), slot("spring", { target: "2027-05-20", allocation: "bonus", bonusId: "grant" })], [{
    ...p, bonuses: [{ id: "grant", amount: 1, reason: "Spring", at: "2026-07-01T00:00:00Z" }],
  }]);
  await expect(page.locator(".aam-grid tfoot td").nth(10).locator(".aam-footer-total")).toHaveText("1");
  await page.getByLabel("From month", { exact: true }).fill("2027-01");
  await page.getByLabel("Through month", { exact: true }).fill("2027-12");
  const springCell = page.getByRole("cell", { name: "The Mercer House, May 2027, 1 activation", exact: true });
  await expect(springCell.locator(".bonus")).toHaveCount(1);
  await expect(page.locator(".aam-grid tfoot td").nth(4).locator(".aam-footer-total")).toHaveText("1");
  expect((await stored(page)).periods).toHaveLength(1);
});

test("occupied cells can add a matched opportunity without treating offer recipients as an award", async ({ page }) => {
  await seed(page, [slot("existing")]);
  await cell(page, "Nov", 1).click();
  await panel(page).getByRole("button", { name: "Cancel", exact: true }).click();
  await panel(page).getByRole("button", { name: "Schedule another article", exact: true }).click();
  await panel(page).getByLabel("Select Fine Dining", { exact: true }).check();
  await panel(page).getByLabel("Claim deadline").fill("2026-11-10");
  await chooseOption(panel(page).getByLabel("Add publisher to Fine Dining", { exact: true }), "open-air-journal");
  await panel(page).getByRole("region", { name: "Fine Dining", exact: true }).getByRole("button", { name: "Add", exact: true }).click();
  await panel(page).getByRole("button", { name: "Offer to publishers" }).click();
  expect((await stored(page)).slots).toHaveLength(2);
  await expect(panel(page).locator(".aam-month-item").filter({ hasText: "Available to publishers" })).toHaveCount(1);
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).articles.length, awardKey)).toBe(0);
});

test("award details honor staff deadline extensions and distinguish the unchanged planned date", async ({ page }) => {
  await seed(page, [slot("committed")], [p], [award("committed")]);
  await page.evaluate(() => localStorage.setItem("curacity-mission-control-overrides-v1", JSON.stringify({
    version: 1, overrides: { "award:award-committed": { dueDate: "2026-12-10", history: [
      { kind: "deadline", from: "2026-11-20", to: "2026-12-10", at: "2026-11-02T00:00:00Z" },
    ] } },
  })));
  await page.reload();
  await cell(page, "Nov", 1).click();
  await expect(panel(page).locator(".delivery-date")).toContainText("Dec 10, 2026");
  await expect(panel(page).locator(".delivery-date")).toContainText("Extended by staff");
  await expect(panel(page).getByRole("button", { name: "Edit article plan" })).toHaveCount(0);
});

test("correcting an awarded hotel's identity does not make its original slot available again", async ({ page }) => {
  await seed(page, ["awarded", "two", "three", "four"].map(id => slot(id)), [p], [award("awarded")]);
  await page.evaluate(() => localStorage.setItem("curacity-mission-control-overrides-v1", JSON.stringify({
    version: 1, overrides: { "award:award-awarded": { hotelId: "atelier-no-8", history: [
      { kind: "hotel", from: "mercer-house", to: "atelier-no-8", at: "2026-11-02T00:00:00Z" },
    ] } },
  })));
  await page.reload();
  await cell(page, "Nov", 4).click();
  await expect(panel(page).getByRole("button", { name: "Schedule another article", exact: true })).toBeDisabled();
  expect((await stored(page)).slots).toHaveLength(4);
});

for (const width of [1440, 820, 390]) {
  test(`matrix, keyboard panel and empty setup cell work at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 960 });
    await seed(page, [slot("existing")]);
    await expect(page.locator(".aam-grid thead th")).toHaveCount(13);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await cell(page, "Nov", 1).focus();
    await page.keyboard.press("Space");
    await expect(panel(page)).toBeVisible();
    await expect(panel(page).getByLabel("Select Fine Dining", { exact: true })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(cell(page, "Nov", 1)).toBeFocused();
    await page.getByLabel("From month", { exact: true }).fill("2027-01");
    await page.getByLabel("Through month", { exact: true }).fill("2027-12");
    await expect(page.getByRole("columnheader", { name: "Jan 2027", exact: true })).toBeAttached();
    const missing = page.getByRole("cell", { name: "Atelier No. 8, Jan 2027, 0 activations", exact: true });
    await missing.focus(); await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Set up annual period" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.getByRole("button", { name: "Close schedule panel" }).click();
    await page.getByLabel("From month", { exact: true }).fill("2026-01");
    await page.getByLabel("Through month", { exact: true }).fill("2026-12");
    await cell(page, "Nov", 1).focus(); await page.keyboard.press("Enter");
    await page.screenshot({ path: `generated-artifacts/matrix-panel-${width}.jpg`, animations: "disabled" });
    await expect(panel(page).getByLabel("Planning month")).toHaveValue("2026-11");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    expect(await panel(page).evaluate(el => getComputedStyle(el).overflowY)).toBe("auto");
    expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden");
    await expect(panel(page).getByLabel("Select Fine Dining", { exact: true })).toBeFocused();
    expect(await panel(page).locator(".tpc-head input").first().evaluate(el => el.getBoundingClientRect().width)).toBeLessThanOrEqual(22);
    await page.screenshot({ path: `generated-artifacts/matrix-editor-${width}.jpg`, animations: "disabled" });
    await page.keyboard.press("Escape");
    await expect(cell(page, "Nov", 1)).toBeFocused();
  });
}
