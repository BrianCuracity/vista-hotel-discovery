import { test, expect, type Page } from "@playwright/test";

const slot = { id: "drawer-slot", periodId: "drawer-period", hotelId: "mercer-house", target: "", planningMonth: "2026-11", topicId: "fine-dining", recipients: ["luxury-columnist"], interestBy: "2026-11-10", status: "draft", allocation: "base" };
const snapshot = { id: "mercer-house:fine-dining:drawer-slot", plannedSlotId: slot.id, hotel: "The Mercer House", city: "New York City", region: "New York", type: "Planned hotel topic", topicId: "fine-dining", topic: "Fine Dining", image: "", standout: "Fixture", source: { title: "Staff plan", url: "", checkedOn: "", evidence: "Fixture" }, claimBy: "2026-11-10", publication: "Nov 23, 2026", publicationStart: "2026-11-23", publicationEnd: "2026-11-23" };
async function seed(page: Page, stage: "draft" | "visible" | "committed" | "published") {
  await page.goto("/mission-control?section=annual");
  await page.evaluate(({ slot, snapshot, stage }) => {
    localStorage.setItem("curacity-mission-planning-v1", JSON.stringify({ version: 1, revision: 1, hotelSetupVersion: 1,
      periods: [{ id: slot.periodId, hotelId: slot.hotelId, tier: "Select", start: "2026-01-01", end: "2026-12-31", bonuses: [], history: [], reservationsInitialized: true }],
      slots: [{ ...slot, status: stage === "draft" ? "draft" : "visible" }],
      definitions: [["fine-dining", "Fine Dining"], ["architecture", "Architecture & Design"], ["wellness", "Wellness & Spa"]].map(([id, name]) => ({ id, name, kind: "topic", description: "", relatedIds: [], retired: false, source: "Fixture" })),
    }));
    localStorage.setItem("curacity-awarded-activations-v1", JSON.stringify({ version: 1, articles: ["committed", "published"].includes(stage) ? [{
      id: "drawer-award", brandId: "luxury-columnist", opportunityId: snapshot.id, opportunitySnapshot: snapshot, awardedAt: "2026-11-01T00:00:00Z",
      status: stage === "published" ? "published" : "in-progress", publicationWindow: snapshot.publication, publicationStart: snapshot.publicationStart, publicationEnd: snapshot.publicationEnd, supportingHotelIds: [],
      ...(stage === "published" ? { publication: { url: "https://publisher.com/drawer-story", recordedAt: "2026-11-03T12:00:00Z", launchDate: "2026-11-02" } } : {}),
    }] : [] }));
  }, { slot, snapshot, stage });
  await page.reload();
  await page.getByLabel("From month", { exact: true }).fill("2026-01");
  await page.getByLabel("Through month", { exact: true }).fill("2026-12");
  await page.getByRole("cell", { name: /The Mercer House, Nov 2026/ }).click();
}

test("unassigned drawer shows comparable cards; topic-specific publisher edits persist", async ({ page }) => {
  await seed(page, "draft");
  const drawer = page.getByRole("dialog", { name: "The Mercer House" });
  await expect(drawer.locator(".tpc-card")).not.toHaveCount(0);
  await expect(drawer.getByLabel("Select Fine Dining", { exact: true })).toBeChecked();
  await expect(drawer.getByLabel("4th of 10")).toBeVisible();
  const add = drawer.getByLabel("Add publisher to Fine Dining", { exact: true });
  for (const id of ["open-air-journal", "table-notebook", "design-dispatch", "city-weekender", "slow-stays"]) {
    await add.selectOption(id);
    await drawer.getByRole("region", { name: "Fine Dining", exact: true }).getByRole("button", { name: "Add", exact: true }).click();
  }
  await expect(drawer.getByRole("region", { name: "Fine Dining", exact: true }).locator("li")).toHaveCount(6);
  await drawer.getByRole("button", { name: "Save article plan", exact: true }).click();
  await page.reload();
  await page.getByRole("cell", { name: /The Mercer House, Nov 2026/ }).click();
  await expect(page.getByRole("region", { name: "Fine Dining", exact: true }).locator("li")).toHaveCount(6);
  await page.getByLabel("Select Architecture & Design", { exact: true }).check();
  await expect(page.getByRole("region", { name: "Architecture & Design", exact: true }).locator("li")).toHaveCount(3);
});

test("matched drawer uses actual status without exposing manual lifecycle controls", async ({ page }) => {
  await seed(page, "visible");
  await expect(page.locator('.aam-lifecycle [aria-current="step"]')).toHaveText("Available to publishers");
  await expect(page.locator(".aam-lifecycle button")).toHaveCount(0);
  await expect(page.locator(".tpc-card")).not.toHaveCount(0);
  await expect(page.getByRole("button", { name: "Offer to publishers", exact: true })).toHaveCount(0);
  await page.getByLabel("Staff notes", { exact: true }).fill("Already available — preserve marketplace visibility.");
  await page.getByRole("button", { name: "Save article plan", exact: true }).click();
  await expect(page.locator('.aam-lifecycle [aria-current="step"]')).toHaveText("Available to publishers");
  await page.reload();
  await page.getByRole("cell", { name: /The Mercer House, Nov 2026/ }).click();
  await expect(page.locator('.aam-lifecycle [aria-current="step"]')).toHaveText("Available to publishers");
  await expect(page.getByRole("button", { name: "Offer to publishers", exact: true })).toHaveCount(0);
});

test("committed drawer shows one publisher and the actual delivery date", async ({ page }) => {
  await seed(page, "committed");
  const detail = page.getByRole("region", { name: "Committed article details" });
  await expect(page.locator('.aam-lifecycle [aria-current="step"]')).toHaveText("Claimed");
  await expect(detail).toContainText("Committed activation");
  await expect(detail).toContainText("Luxury Columnist");
  await expect(detail).toContainText("Committed delivery date");
  await expect(detail).toContainText("Nov 23, 2026");
  await expect(page.locator(".tpc")).toHaveCount(0);
  await expect(page.locator(".aam-article-meta")).toHaveCount(0);
  await page.getByRole("dialog", { name: "The Mercer House" }).screenshot({ path: "generated-artifacts/claimed-activation-drawer.png", animations: "disabled" });
});

test("published drawer shows actual launch date and URL, including phone width", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await seed(page, "published");
  await page.getByRole("dialog", { name: "The Mercer House" }).screenshot({ path: "generated-artifacts/published-activation-drawer.png", animations: "disabled" });
  await page.setViewportSize({ width: 390, height: 844 });
  await seed(page, "published");
  const detail = page.getByRole("region", { name: "Published article details" });
  await expect(detail).toContainText("Launch date");
  await expect(detail).toContainText("Nov 2, 2026");
  await expect(detail.getByRole("link")).toHaveAttribute("href", "https://publisher.com/drawer-story");
  await expect(page.locator('.aam-lifecycle [aria-current="step"]')).toHaveText("Published");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
});

test("publisher submission carries an explicit launch date into the published drawer", async ({ page }) => {
  await seed(page, "committed");
  await page.goto("/content/drawer-award");
  await page.getByLabel("Article launch date", { exact: true }).fill("2026-11-02");
  await page.getByLabel("Published article URL", { exact: true }).fill("https://publisher.com/new-delivery");
  await page.getByRole("button", { name: "Record publication", exact: true }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("curacity-awarded-activations-v1")!).articles[0].publication?.launchDate)).toBe("2026-11-02");
  await page.goto("/mission-control?section=annual");
  await page.getByLabel("From month", { exact: true }).fill("2026-01");
  await page.getByLabel("Through month", { exact: true }).fill("2026-12");
  await page.getByRole("cell", { name: /The Mercer House, Nov 2026/ }).click();
  await expect(page.locator(".aam-delivery")).toContainText("Nov 2, 2026");
  await expect(page.locator(".aam-delivery a")).toHaveAttribute("href", "https://publisher.com/new-delivery");
  await page.screenshot({ path: "generated-artifacts/live-published-drawer.jpg", animations: "disabled" });
  await page.keyboard.press("Escape");
  await seed(page, "draft");
  await page.screenshot({ path: "generated-artifacts/live-topic-card-drawer.jpg", animations: "disabled" });
});

test("Isla Linen displays sample metrics and fictitious publishers for every topic", async ({ page }) => {
  await seed(page, "draft");
  await page.evaluate(() => {
    const key = "curacity-mission-planning-v1";
    const state = JSON.parse(localStorage.getItem(key)!);
    state.periods[0].hotelId = "isla-linen";
    Object.assign(state.slots[0], { hotelId: "isla-linen", topicId: "", recipients: [] });
    for (const [id, name] of [["arts-culture", "Arts & Culture"], ["art-hotels", "Art-Led Hotels"]]) {
      state.definitions.push({ id, name, kind: "topic", description: "", relatedIds: [], retired: false, source: "Fixture" });
    }
    localStorage.setItem(key, JSON.stringify(state));
  });
  await page.reload();
  await page.getByLabel("From month", { exact: true }).fill("2026-01");
  await page.getByLabel("Through month", { exact: true }).fill("2026-12");
  await page.getByRole("cell", { name: /Isla Linen, Nov 2026/ }).click();
  const drawer = page.getByRole("dialog", { name: "Isla Linen" });
  await expect(drawer.locator(".tpc-card")).toHaveCount(3);
  for (const card of await drawer.locator(".tpc-card").all()) {
    await expect(card.locator(".tpc-rank")).not.toContainText("Unavailable");
    await expect(card.locator(".tpc-rate")).toContainText("%");
    await expect(card.locator("li")).toHaveCount(5);
  }
  await expect(drawer.getByText("Sample performance & recommendations", { exact: true })).toBeVisible();
  await page.screenshot({ path: "generated-artifacts/isla-linen-populated-drawer.jpg", animations: "disabled" });
});
