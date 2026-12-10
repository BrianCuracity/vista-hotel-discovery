import { test, expect, type Page } from "@playwright/test";
import { chooseOption } from "./helpers/picklist";

const planningKey = "curacity-mission-planning-v1";
const awardsKey = "curacity-awarded-activations-v1";
const id = "mercer-house:fine-dining:monthly";
const sibling = "mercer-house:architecture:monthly";
const period = { id: "p", hotelId: "mercer-house", start: "2026-01-01", end: "2026-12-31", tier: "Select", bonuses: [], history: [], reservationsInitialized: true };
const slot = { id: "monthly", periodId: "p", hotelId: "mercer-house", topicId: "fine-dining", recipients: ["luxury-columnist"],
  allocation: "base", target: "", planningMonth: "2026-11", interestBy: "2026-11-16", status: "visible",
  offers: [{ topicId: "fine-dining", recipients: ["luxury-columnist", "table-notebook"] }, { topicId: "architecture", recipients: ["design-dispatch"] }] };
async function seed(page: Page, slots = [slot], periodPatch = {}) {
  await page.clock.install({ time: new Date("2026-11-04T15:00:00Z") });
  await page.goto("/");
  await page.evaluate(({ slots, period, periodPatch, planningKey, awardsKey }) => {
    localStorage.clear();
    localStorage.setItem(planningKey, JSON.stringify({ version: 1, revision: 1, hotelSetupVersion: 1,
      periods: [{ ...period, ...periodPatch }], slots,
      definitions: [["fine-dining", "Fine Dining"], ["architecture", "Architecture & Design"], ["wellness", "Wellness & Spa"], ["boutique", "Boutique Hotels"]]
        .map(([id, name]) => ({ id, name, kind: "topic", description: "", relatedIds: [], retired: false, source: "Fixture" })),
    }));
    localStorage.setItem(awardsKey, JSON.stringify({ version: 1, articles: [] }));
    localStorage.setItem("curacity-curated-active-brand", "luxury-columnist");
  }, { slots, period, periodPatch, planningKey, awardsKey });
  await page.goto(`/hotels/mercer-house?brand=luxury-columnist&opportunity=${id}`);
}
const savedAwards = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)!).articles, awardsKey);
async function expressInterest(page: Page, date = "2026-11-25") {
  await page.getByRole("button", { name: "Express interest", exact: false }).click();
  await page.getByLabel("Proposed publication date").fill(date);
  await page.getByRole("button", { name: "Save interest", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
}
async function drawer(page: Page) {
  await page.goto("/mission-control?section=annual");
  await page.getByLabel("From month", { exact: true }).fill("2026-01");
  await page.getByLabel("Through month", { exact: true }).fill("2026-12");
  await page.getByRole("cell", { name: /The Mercer House, Nov 2026/ }).click();
  return page.getByRole("dialog", { name: "The Mercer House" });
}
test("multiple publishers express interest, staff assign one, then the publisher publishes", async ({ page }) => {
  await seed(page);
  await expect(page.locator(".co-reference__facts")).toContainText("Not verified");
  await expect(page.locator(".co-reference__contact")).toContainText("No verified contact listed");
  const sheetHref = await page.getByRole("link", { name: "Download fact sheet" }).getAttribute("href");
  const sheet = decodeURIComponent(sheetHref!.split(",")[1]);
  expect(sheet).toContain("no verified official hotel contact");
  expect(sheet).toContain("no verified official property evidence");
  await expect(page.locator(".hd-hotel-overview")).toContainText("no verified official property evidence");
  await expect(page.getByText("2026-11-16", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Express interest" }).click();
  await expect(page.getByRole("dialog")).toContainText("Curacity will review");
  await expect(page.getByRole("button", { name: "Save interest", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  expect(await savedAwards(page)).toHaveLength(0);
  await expressInterest(page);
  expect(await savedAwards(page)).toHaveLength(0);
  await page.goto(`/hotels/mercer-house?brand=table-notebook&opportunity=${id}`);
  await expressInterest(page, "2026-11-26");
  expect(await savedAwards(page)).toHaveLength(0);
  await page.goto(`/hotels/mercer-house?brand=design-dispatch&opportunity=${sibling}`);
  await expressInterest(page, "2026-11-27");
  await page.goto("/mission-control?view=marketplace");
  await expect(page.locator(".aw-status-chip").filter({ hasText: "Interested" })).toHaveCount(2);
  let panel = await drawer(page);
  await expect(panel.getByRole("radio")).toHaveCount(3);
  await panel.getByRole("radio", { name: /Luxury Columnist/ }).check();
  await panel.getByLabel("Assigned publication date").fill("2026-11-25");
  await panel.getByRole("button", { name: "Assign activation", exact: true }).click();
  await expect.poll(async () => (await savedAwards(page)).length).toBe(1);
  const [award] = await savedAwards(page);
  expect(award.publicationEnd).toBe("2026-11-25");
  expect(award.seenAt).toBeUndefined();
  await page.goto(`/hotels/mercer-house?brand=design-dispatch&opportunity=${sibling}`);
  await expect(page.getByRole("button", { name: "Express interest" })).toHaveCount(0);
  await page.goto("/?brand=luxury-columnist");
  await expect(page.locator(`a[href*="opportunity=${encodeURIComponent(id)}"]`)).toHaveCount(0);
  await page.goto("/content");
  await page.getByRole("combobox", { name: "Switch publishing brand", exact: true }).selectOption("luxury-columnist");
  await expect(page.locator(".aa-card").filter({ hasText: "Fine Dining" })).toBeVisible();
  await expect(page.getByLabel("1 unread awards")).toBeVisible();
  panel = await drawer(page);
  await expect(panel.getByRole("region", { name: "Assigned article details" })).toContainText("Luxury Columnist");
  await expect(panel.locator(".tpc")).toHaveCount(0);
  await page.goto("/content");
  await page.getByRole("button", { name: "Open activation" }).click();
  await page.getByLabel("Article launch date").fill("2026-11-03");
  await page.getByLabel("Published article URL").fill("https://www.publisher.com/monthly-article/#top");
  await page.getByRole("button", { name: "Record publication" }).click();
  await expect.poll(async () => (await savedAwards(page))[0].status).toBe("published");
  await page.goto("/content?tab=past");
  await expect(page.locator(".aa-card")).toContainText("Publication recorded");
  await page.setViewportSize({ width: 390, height: 844 });
  panel = await drawer(page);
  await expect(panel.getByRole("region", { name: "Published article details" })).toContainText("Nov 3, 2026");
  await expect(panel.getByRole("link", { name: "https://publisher.com/monthly-article" })).toBeVisible();
  await expect(panel.locator(".tpc")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
});
test("staff edits two independent topic recipient lists and persists more than five brands", async ({ page }) => {
  await seed(page);
  const panel = await drawer(page);
  const dining = panel.getByRole("region", { name: "Fine Dining", exact: true });
  for (const brand of ["open-air-journal", "design-dispatch", "city-weekender", "slow-stays", "wellness-notes"]) {
    await chooseOption(dining.getByLabel("Add publisher to Fine Dining", { exact: true }), brand);
    await dining.getByRole("button", { name: "Add", exact: true }).click();
  }
  const architecture = panel.getByRole("region", { name: "Architecture & Design", exact: true });
  await chooseOption(architecture.getByLabel("Add publisher to Architecture & Design"), "city-weekender");
  await architecture.getByRole("button", { name: "Add", exact: true }).click();
  await panel.getByRole("button", { name: "Save article plan", exact: true }).click();
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).slots[0], planningKey);
  expect(saved.offers.find((o: { topicId: string }) => o.topicId === "fine-dining").recipients).toHaveLength(7);
  expect(saved.offers.find((o: { topicId: string }) => o.topicId === "architecture").recipients).toEqual(["design-dispatch", "city-weekender"]);
  await page.reload();
  // Selected reservations are now URL-addressed and reopen on reload.
  await expect(page.getByRole("dialog", { name: "The Mercer House" })).toBeVisible();
  await expect(dining.locator("li")).toHaveCount(7);
  await expect(architecture.locator("li")).toHaveCount(2);
});
test("Interested assignment drawer remains readable on phone, tablet and desktop", async ({ page }) => {
  await seed(page);
  await expressInterest(page);
  const panel = await drawer(page);
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 960 });
    await expect(panel.getByRole("heading", { name: "Interested publishers" })).toBeVisible();
    await expect(panel.getByRole("radio", { name: /Luxury Columnist/ })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
    expect(await panel.locator(".aam-assignment").evaluate(el => el.scrollWidth <= el.clientWidth)).toBeTruthy();
    const fonts = await panel.locator(".aam-assignment p, .aam-assignment label, .aam-lifecycle span").evaluateAll(elements => elements.map(el => parseFloat(getComputedStyle(el).fontSize)));
    expect(Math.min(...fonts)).toBeGreaterThanOrEqual(14);
  }
});
test("concurrent staff assignments choose only one publisher across tabs", async ({ page, context }) => {
  await seed(page);
  await expressInterest(page);
  const other = await context.newPage();
  await other.clock.install({ time: new Date("2026-11-04T15:00:00Z") });
  await other.goto(`/hotels/mercer-house?brand=design-dispatch&opportunity=${sibling}`);
  await expressInterest(other);
  const first = await drawer(page);
  const second = await drawer(other);
  await first.getByRole("radio", { name: /Luxury Columnist/ }).check();
  await second.getByRole("radio", { name: /Design Dispatch/ }).check();
  const firstButton = await first.getByRole("button", { name: "Assign activation", exact: true }).elementHandle();
  const secondButton = await second.getByRole("button", { name: "Assign activation", exact: true }).elementHandle();
  await Promise.all([firstButton!.evaluate(el => el.click()), secondButton!.evaluate(el => el.click())]);
  await expect.poll(async () => (await savedAwards(page)).length).toBe(1);
  expect(await savedAwards(page)).toHaveLength(1);
  await other.close();
});
test("future and closed offers are unavailable on listing and deep links; cutoff stays open through NY day", async ({ page }) => {
  await seed(page);
  await page.clock.setFixedTime(new Date("2026-09-01T03:59:59Z"));
  await page.reload();
  await expect(page.getByRole("button", { name: "Express interest" })).toHaveCount(0);
  await page.clock.setFixedTime(new Date("2026-11-17T04:59:59Z"));
  await page.reload();
  await expect(page.getByRole("button", { name: "Express interest" })).toBeVisible();
  await page.clock.setFixedTime(new Date("2026-11-17T05:00:00Z"));
  await page.reload();
  await expect(page.getByRole("button", { name: "Express interest" })).toHaveCount(0);
  const panel = await drawer(page);
  // The current annual drawer exposes the saved deadline as a field rather
  // than the retired prose status. The publisher assertions above cover cutoff.
  await expect(panel.getByLabel("Interest deadline", { exact: true })).toHaveValue("2026-11-16");
});
test("interest rechecks staff targeting changed while its form is open", async ({ page }) => {
  await seed(page);
  await page.getByRole("button", { name: "Express interest" }).click();
  await page.getByLabel("Proposed publication date").fill("2026-11-25");
  await page.evaluate(key => {
    const data = JSON.parse(localStorage.getItem(key)!);
    data.slots[0].offers[0].recipients = ["table-notebook"];
    data.revision++;
    localStorage.setItem(key, JSON.stringify(data));
  }, planningKey);
  await page.getByRole("button", { name: "Save interest", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Hotel topic unavailable" })).toBeVisible();
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).slots[0].interests, planningKey)).toBeUndefined();
  expect(await savedAwards(page)).toHaveLength(0);
});
test("interest storage failure leaves no activation or partial sibling closure", async ({ page }) => {
  await seed(page);
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key === "curacity-mission-planning-v1") throw new DOMException("Denied", "QuotaExceededError");
      return original.call(this, key, value);
    };
  });
  await page.getByRole("button", { name: "Express interest" }).click();
  await page.getByLabel("Proposed publication date").fill("2026-11-25");
  await page.getByRole("button", { name: "Save interest", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("Nothing was committed");
  expect(await savedAwards(page)).toHaveLength(0);
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).slots[0], planningKey);
  expect(saved.offers).toHaveLength(2);
  expect(saved.status).toBe("visible");
});
test("cancelled legacy base and retired bonus reservations survive migration and reload without reopening staff drafts", async ({ page }) => {
  const empty = { ...slot, topicId: "", recipients: [], offers: undefined, interestBy: "", status: "withdrawn" };
  await seed(page, [
    { ...empty, id: "cancelled-base" },
    { ...empty, id: "cancelled-bonus", allocation: "bonus", bonusId: "retired-grant" },
    { ...empty, id: "staff-draft", status: "draft" },
  ], { reservationsInitialized: false, bonuses: [{ id: "retired-grant", amount: 1, reason: "Cancelled", retired: true, at: "2026-10-01T12:00:00Z" }] });
  for (let reload = 0; reload < 3; reload++) {
    await page.goto("/mission-control?section=annual");
    await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key)!).periods[0].reservationsInitialized, planningKey)).toBe(true);
    const state = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), planningKey);
    for (const id of ["cancelled-base", "cancelled-bonus"]) {
      expect(state.slots.find((s: { id: string }) => s.id === id).status).toBe("withdrawn");
      expect(state.slots.find((s: { id: string }) => s.id === id).offers).toBeUndefined();
    }
    expect(state.slots.find((s: { id: string }) => s.id === "staff-draft").status).toBe("draft");
    expect(state.slots.filter((s: { status: string }) => s.status !== "withdrawn")).toHaveLength(3);
    expect(state.periods[0].bonuses[0].retired).toBe(true);
    await expect(page.getByText("Planning storage is unavailable.", { exact: false })).toHaveCount(0);
  }
});
test("an earlier staff deadline remains closed after migration and repeated reloads", async ({ page }) => {
  await seed(page, [{ ...slot, offers: undefined, interestBy: "2026-11-05" }]);
  await page.clock.setFixedTime(new Date("2026-11-06T05:00:00Z"));
  for (let reload = 0; reload < 3; reload++) {
    await page.reload();
    await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key)!).slots[0].claimDeadlineOverride, planningKey)).toBe(true);
    expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).slots[0].interestBy, planningKey)).toBe("2026-11-05");
    await expect(page.getByRole("link", { name: "View hotel & topic: The Mercer House, Fine Dining" })).toHaveCount(0);
    const attempt = await page.evaluate(async () => {
      const { saveMarketplaceClaim } = await import("/src/hotel-discovery/marketplaceClaim.ts");
      try {
        await saveMarketplaceClaim(localStorage, navigator.locks, "luxury-columnist", "mercer-house:fine-dining:monthly", "2026-11-26");
        return "incorrect-success";
      } catch (error) { return String(error); }
    });
    expect(attempt).not.toBe("incorrect-success");
    expect(await savedAwards(page)).toHaveLength(0);
  }
});
