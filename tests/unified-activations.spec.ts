import { test, expect, type Page } from "@playwright/test";
import { chooseOption, expectOption } from "./helpers/picklist";

const planningKey = "curacity-mission-planning-v1";
const awardsKey = "curacity-awarded-activations-v1";
async function seed(page: Page) {
  await page.clock.setFixedTime(new Date("2026-11-04T15:00:00Z"));
  await page.goto("/");
  await page.evaluate(({ planningKey, awardsKey }) => {
    localStorage.clear();
    const period = { id: "annual", hotelId: "mercer-house", start: "2026-01-01", end: "2026-12-31", tier: "Select", bonuses: [{ id: "extra", amount: 1, reason: "Extra assignment", at: "2026-01-01T00:00:00Z" }], history: [], reservationsInitialized: true };
    const base = { periodId: "annual", hotelId: "mercer-house", topicId: "fine-dining", target: "", planningMonth: "2026-11", interestBy: "2026-11-16", recipients: ["luxury-columnist"], status: "visible", allocation: "base",
      offers: [{ topicId: "fine-dining", recipients: ["luxury-columnist", "table-notebook"] }, { topicId: "architecture", recipients: ["design-dispatch"] }] };
    const slots = [{ ...base, id: "offered" }, { ...base, id: "bonus", allocation: "bonus", bonusId: "extra" }, { ...base, id: "history", planningMonth: "2026-04", interestBy: "2026-03-16" }];
    const snapshot = { id: "mercer-house:fine-dining:history", plannedSlotId: "history", hotel: "The Mercer House", city: "New York", region: "New York", topicId: "fine-dining", topic: "Fine Dining", image: "", standout: "", type: "Townhouse hotel", claimBy: "2026-03-16", publication: "April 2026", publicationStart: "2026-04-01", publicationEnd: "2026-04-30", planningMonth: "2026-04", annualStart: "2026-01-01", annualEnd: "2026-12-31", source: { title: "Fictional test", url: "", checkedOn: "", evidence: "" } };
    localStorage.setItem(planningKey, JSON.stringify({ version: 1, revision: 1, hotelSetupVersion: 1, periods: [period], slots,
      definitions: [["fine-dining", "Fine Dining"], ["architecture", "Architecture & Design"]].map(([id, name]) => ({ id, name, kind: "topic", description: "", relatedIds: [], retired: false, source: "Fixture" })) }));
    localStorage.setItem(awardsKey, JSON.stringify({ version: 1, articles: [{ id: "historical", brandId: "luxury-columnist", opportunityId: snapshot.id, opportunitySnapshot: snapshot, awardedAt: "2026-03-04T15:00:00Z", status: "published", publicationWindow: "April 2026", publicationStart: "2026-04-01", publicationEnd: "2026-04-30", supportingHotelIds: [],
      publication: { url: "https://publisher.com/original", recordedAt: "2026-04-12T15:00:00Z", launchDate: "2026-04-10" } }] }));
    localStorage.setItem("curacity-content-projects-v1", JSON.stringify({ version: 2, projects: [], drafts: [] }));
  }, { planningKey, awardsKey });
  await page.goto("/mission-control");
  await expect(page.getByRole("heading", { name: "Activations", exact: true })).toBeVisible();
}
test("shared picklists support keyboard selection, typeahead, cancellation and focus", async ({ page }) => {
  await seed(page);
  const publisher = page.getByRole("combobox", { name: "Publisher", exact: true });
  expect(await publisher.evaluate(element => parseFloat(getComputedStyle(element).fontSize))).toBe(14);
  await publisher.focus();
  await publisher.press("ArrowDown");
  await expect(publisher).toHaveAttribute("aria-expanded", "true");
  expect(await page.getByRole("option").first().evaluate(element => parseFloat(getComputedStyle(element).fontSize))).toBe(14);
  await publisher.press("End");
  const activeOption = page.locator(`[id="${await publisher.getAttribute("aria-activedescendant")}"]`);
  await expect(activeOption).toBeInViewport();
  const lastValue = await activeOption.getAttribute("data-value");
  await publisher.press("Enter");
  await expectOption(publisher, lastValue!);
  await expect(publisher).toBeFocused();
  await publisher.press("Home");
  await publisher.press("Enter");
  await expectOption(publisher, "");
  await publisher.press("l");
  await publisher.press("u");
  await publisher.press("Enter");
  await expectOption(publisher, "luxury-columnist");
  await publisher.press("ArrowDown");
  await publisher.press("ArrowDown");
  await publisher.press("Escape");
  await expect(publisher).toHaveAttribute("aria-expanded", "false");
  await expectOption(publisher, "luxury-columnist");
  await publisher.press("ArrowDown");
  await publisher.press("Tab");
  await expect(publisher).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByLabel("Search", { exact: true })).toBeFocused();
  await chooseOption(publisher, "");
  await expect(publisher).toBeFocused();
  await expect(publisher).toHaveAttribute("aria-expanded", "false");
  await publisher.click();
  await page.getByRole("heading", { name: "Activations", exact: true }).click();
  await expect(publisher).toHaveAttribute("aria-expanded", "false");
});

test("Past Activations preserves claimed and published records and legacy ledger links", async ({ page }) => {
  await seed(page);
  await page.evaluate(key => {
    const state = JSON.parse(localStorage.getItem(key)!);
    const { publication: _publication, ...historical } = state.articles[0];
    state.articles.push({ ...historical, id: "unlinked-claim", status: "in-progress",
      opportunityId: "mercer-house:fine-dining:existing-claim", opportunitySnapshot: { ...historical.opportunitySnapshot, id: "mercer-house:fine-dining:existing-claim", plannedSlotId: "unlinked-old-reservation" } });
    localStorage.setItem(key, JSON.stringify(state));
  }, awardsKey);
  await page.goto("/mission-control?section=activations");
  await expect(page.getByRole("button", { name: "Past Activations", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("region", { name: "Past Activations", exact: true })).toBeVisible();
  await expect(page.locator(".aw-table tbody tr")).toHaveCount(2);
  const status = page.getByRole("combobox", { name: "Status", exact: true });
  await chooseOption(status, "Claimed");
  await expect(page.locator(".aw-table tbody tr")).toHaveCount(1);
  await expect(page.locator(".aw-table tbody")).toContainText("Claimed");
  await page.locator(".aw-table tbody button").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/view=ledger/);
  await chooseOption(status, "Published");
  await expect(page.locator(".aw-table tbody")).toContainText("Published");
  await page.goto("/mission-control?activation=award%3Aunlinked-claim");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Past Activations", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(page.locator(".aw-table tbody tr")).toHaveCount(2);
});

test("compact section picklist and all views fit phone, tablet and desktop", async ({ page }) => {
  await seed(page);
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/mission-control");
    if (width < 900) {
      const sections = page.getByRole("combobox", { name: "Mission Control section" });
      await sections.click();
      await expect(page.getByRole("option", { name: "Taxonomies", exact: true })).toBeVisible();
      await page.getByRole("option", { name: "Taxonomies", exact: true }).click();
    } else {
      await page.getByRole("navigation", { name: "Mission Control sections" }).getByRole("button", { name: "Taxonomies", exact: true }).click();
    }
    await expect(page.getByRole("heading", { name: "Taxonomies", exact: true })).toBeVisible();
    await chooseOption(page.getByRole("combobox", { name: "Definition type", exact: true }), "topic");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    for (const view of ["plan", "marketplace", "ledger"]) {
      await page.goto(`/mission-control?view=${view}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const hotel = page.getByRole("combobox", { name: "Hotel", exact: true });
      await hotel.click();
      await expect(page.getByRole("listbox", { name: "Hotel", exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await hotel.press("Escape");
      const tableContainer = page.locator(view === "plan" ? ".aam-scroll" : ".aw-table-wrap");
      const bounds = await tableContainer.boundingBox();
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
    }
  }
});

test("drawer picklist Escape closes the list before the drawer", async ({ page }) => {
  await seed(page);
  await page.getByRole("button", { name: "Add bonus article", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Add bonus article" });
  const hotel = dialog.getByRole("combobox", { name: "Hotel", exact: true });
  await hotel.focus();
  await hotel.press("End");
  await hotel.press("Escape");
  await expect(dialog).toBeVisible();
  await expect(hotel).toBeFocused();
  await expect(hotel).toHaveAttribute("aria-expanded", "false");
  await hotel.press("Escape");
  await expect(dialog).not.toBeVisible();
});

test("publisher and admin switching preserves saved activation records", async ({ page }) => {
  await seed(page);
  const original = await page.evaluate(key => localStorage.getItem(key), awardsKey);
  const switcher = page.getByRole("group", { name: "Curacity workspace" });
  await switcher.getByRole("button", { name: "Publisher", exact: true }).click();
  await expect(page).toHaveURL(/\/content$/);
  await expect(switcher.getByRole("button", { name: "Publisher", exact: true })).toHaveAttribute("aria-pressed", "true");
  await switcher.getByRole("button", { name: "Curacity Admin", exact: true }).click();
  await expect(page).toHaveURL(/\/mission-control$/);
  await expect(page.getByRole("button", { name: "Plan", exact: true })).toHaveAttribute("aria-current", "page");
  await page.getByRole("button", { name: "Past Activations", exact: true }).click();
  await expect(page.locator(".aw-table tbody tr")).toHaveCount(1);
  expect(await page.evaluate(key => localStorage.getItem(key), awardsKey)).toBe(original);
});

test("default Plan, legacy links, independent ranges, shared filters and browser history", async ({ page }) => {
  await seed(page);
  await expect(page.getByRole("button", { name: "Plan", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("navigation", { name: "Mission Control sections" }).getByRole("button")).toHaveCount(2);
  await chooseOption(page.getByLabel("Hotel", { exact: true }), "mercer-house");
  await page.getByLabel("From month", { exact: true }).fill("2026-11");
  await page.getByLabel("Through month", { exact: true }).fill("2027-02");
  await chooseOption(page.getByLabel("Publisher", { exact: true }), "luxury-columnist");
  await page.getByRole("button", { name: "Past Activations", exact: true }).click();
  await expectOption(page.getByRole("combobox", { name: "Hotel", exact: true }), "mercer-house");
  await expectOption(page.getByLabel("Publisher", { exact: true }), "luxury-columnist");
  await expect(page.getByText("Full article history", { exact: false })).toBeVisible();
  await expect(page.locator(".aw-table tbody tr")).toHaveCount(1);
  await expect(page.locator(".aw-table tbody")).toContainText("Apr 10, 2026");
  await page.getByLabel("Actual publication from", { exact: true }).fill("2026-05-01");
  await expect(page.getByRole("heading", { name: "No matching articles" })).toBeVisible();
  await page.getByRole("button", { name: "Plan", exact: true }).click();
  await expect(page.getByLabel("Through month", { exact: true })).toHaveValue("2027-02");
  await page.goBack();
  await expect(page.getByLabel("Actual publication from", { exact: true })).toHaveValue("2026-05-01");
  await page.goForward();
  await expect(page.getByRole("button", { name: "Plan", exact: true })).toHaveAttribute("aria-current", "page");
  for (const [section, tab] of [["annual", "Plan"], ["upcoming", "Marketplace"], ["activations", "Past Activations"]]) {
    await page.goto(`/mission-control?section=${section}`);
    await expect(page.getByRole("button", { name: tab, exact: true })).toHaveAttribute("aria-current", "page");
  }
});
test("Marketplace counts reservations once and expands independent offers, including bonus", async ({ page }) => {
  await seed(page);
  await page.getByRole("button", { name: "Marketplace", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("2 article reservations shown");
  await expect(page.locator(".aw-table tbody tr")).toHaveCount(2);
  const row = page.locator(".aw-table tbody tr").first();
  await row.locator("summary").click();
  await expect(row).toContainText("Architecture & Design");
  await expect(row).toContainText("Design Dispatch");
  await expect(page.locator(".aw-table tbody").getByText("Bonus", { exact: true })).toHaveCount(1);
  await row.getByRole("button", { name: "The Mercer House", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Delivery month · Nov 2026");
  await expect(dialog.locator(".tpc")).toBeVisible();
  await dialog.getByRole("button", { name: "View in Plan", exact: true }).click();
  await expect(page).toHaveURL(/view=plan/);
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await page.getByRole("button", { name: "Marketplace", exact: true }).click();
  await page.getByLabel("Search", { exact: true }).fill("nothing-matches");
  await expect(page.getByRole("heading", { name: "No matching articles" })).toBeVisible();
  await page.getByRole("button", { name: "Clear all filters" }).click();
  await expect(page.locator(".aw-table tbody tr")).toHaveCount(2);
});
test("record Last content update, preserve original publication and follow the same identity across views", async ({ page }) => {
  await seed(page);
  const original = await page.evaluate(key => localStorage.getItem(key), awardsKey);
  await page.goto("/mission-control?activation=award%3Ahistorical");
  let dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Apr 10, 2026");
  await expect(dialog).toContainText("Not recorded");
  await dialog.getByLabel("Last content update", { exact: true }).fill("2026-10-15");
  await dialog.getByRole("button", { name: "Record content update" }).click();
  await expect(dialog.getByRole("status")).toContainText("Change saved");
  expect(await page.evaluate(key => localStorage.getItem(key), awardsKey)).toBe(original);
  await page.keyboard.press("Escape");
  await expect(page.locator(".aw-table tbody")).toContainText("Oct 15, 2026");
  await page.goto("/content/historical");
  await page.getByRole("button", { name: "Edit URL", exact: true }).click();
  await page.getByLabel("Published article URL").fill("https://publisher.com/corrected");
  await page.getByRole("button", { name: "Save URL", exact: true }).click();
  const corrected = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).articles[0], awardsKey);
  expect(corrected.publication.launchDate).toBe("2026-04-10");
  expect(corrected.publication.recordedAt).toBe("2026-04-12T15:00:00Z");
  await page.goto("/mission-control?view=ledger");
  await expect(page.locator(".aw-table tbody")).toContainText("https://publisher.com/corrected");
  await expect(page.locator(".aw-table tbody")).toContainText("Oct 15, 2026");
  await page.reload();
  await page.locator(".aw-table tbody").getByRole("button", { name: "The Mercer House", exact: true }).click();
  dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Oct 15, 2026");
  await dialog.getByRole("button", { name: "View in Plan", exact: true }).click();
  await expect(page).toHaveURL(/reservation=history/);
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
});
test("a first claim closes sibling offers and the same article moves from Marketplace to the published ledger", async ({ page }) => {
  await seed(page);
  await page.goto("/hotels/mercer-house?brand=luxury-columnist&opportunity=mercer-house%3Afine-dining%3Aoffered");
  await page.getByRole("button", { name: /^Claim article/ }).click();
  await page.getByLabel("Expected publication date").fill("2026-11-25");
  await page.getByRole("button", { name: "Confirm article commitment", exact: true }).click();
  await expect.poll(async () => page.evaluate(key => JSON.parse(localStorage.getItem(key)!).articles.length, awardsKey)).toBe(2);
  const article = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).articles.find((a: { id: string }) => a.id !== "historical"), awardsKey);
  await page.goto("/mission-control?view=marketplace&marketplaceStatus=Claimed");
  await expect(page.locator(".aw-table tbody tr")).toHaveCount(1);
  await expect(page.locator(".aw-table tbody")).toContainText("Fine Dining");
  await expect(page.locator(".aw-table tbody")).not.toContainText("Architecture & Design");
  await expect(page.locator(".aw-table tbody")).toContainText("Luxury Columnist");
  await expect(page.locator(".aw-table tbody")).toContainText("Nov 25, 2026");
  await page.locator(".aw-table tbody").getByRole("button", { name: "The Mercer House", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator('.aam-lifecycle [aria-current="step"]')).toHaveText("Claimed");
  await dialog.getByRole("button", { name: "View Past Activations" }).click();
  await expect(page).toHaveURL(new RegExp(`activation=${encodeURIComponent(`award:${article.id}`)}`));
  await page.keyboard.press("Escape");
  await page.goto(`/content/${article.id}`);
  await page.getByLabel("Article launch date").fill("2026-11-04");
  await page.getByLabel("Published article URL").fill("https://publisher.com/new-article");
  await page.getByRole("button", { name: "Record publication", exact: true }).click();
  await expect.poll(async () => page.evaluate(({ key, id }) => JSON.parse(localStorage.getItem(key)!).articles.find((a: { id: string }) => a.id === id).status, { key: awardsKey, id: article.id })).toBe("published");
  await page.goto("/mission-control?view=marketplace&marketplaceStatus=Claimed");
  await expect(page.getByRole("heading", { name: "No matching articles" })).toBeVisible();
  await page.getByRole("button", { name: "Past Activations", exact: true }).click();
  await expect(page.locator(".aw-table tbody tr")).toHaveCount(2);
  const publishedRow = page.locator(".aw-table tbody tr").filter({ hasText: "new-article" });
  await expect(publishedRow).toContainText("Published");
  await expect(publishedRow).toContainText("Nov 4, 2026");
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).articles.length, awardsKey)).toBe(2);
});
test("phone and tablet tables stay within the viewport and drawer keyboard focus is contained", async ({ page }) => {
  await seed(page);
  for (const width of [390, 768]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/mission-control?view=ledger");
    await expect(page.locator(".aw-table tbody tr")).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
    await page.locator(".aw-table tbody").getByRole("button", { name: "The Mercer House", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Shift+Tab");
    expect(await dialog.evaluate(el => el.contains(document.activeElement))).toBeTruthy();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  }
});
test("legacy articles without plan links retain their identity and reopen safely without creating reservations", async ({ page }) => {
  await seed(page);
  await page.evaluate(() => {
    const purpose = { type: "review", other: "" };
    localStorage.setItem("curacity-content-projects-v1", JSON.stringify({ version: 2, drafts: [], projects: [{
      id: "legacy-published", publisherId: "afar", title: "Earlier article", purpose, hotelIds: ["mercer-house"],
      claimedPurpose: purpose, claimedHotelIds: ["mercer-house"], expectedDate: "2024-03-01", topicId: "fine-dining",
      status: "finished", history: [{ status: "claimed", at: "2024-02-01T15:00:00Z" }, { status: "in-progress", at: "2024-02-02T15:00:00Z" }, { status: "finished", at: "2024-03-01T15:00:00Z" }],
      publication: { purpose, hotelIds: ["mercer-house"], topicId: "fine-dining", actualDate: "2024-03-01", url: "https://publisher.com/legacy" },
    }] }));
  });
  await page.goto("/mission-control?view=ledger");
  const before = await page.evaluate(({ planningKey, awardsKey }) => [localStorage.getItem(planningKey), localStorage.getItem(awardsKey)], { planningKey, awardsKey });
  const row = page.locator(".aw-table tbody tr").filter({ hasText: "https://publisher.com/legacy" });
  for (let i = 0; i < 3; i++) {
    await row.getByRole("button", { name: "The Mercer House", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Mar 1, 2024");
    await expect(dialog).toContainText("No new reservation has been inferred");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  }
  expect(await page.evaluate(({ planningKey, awardsKey }) => [localStorage.getItem(planningKey), localStorage.getItem(awardsKey)], { planningKey, awardsKey })).toEqual(before);
});
