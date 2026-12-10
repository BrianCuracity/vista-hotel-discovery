import { test, expect, type Page } from "@playwright/test";

const storageKey = "curacity-awarded-activations-v1";
const pair = "aman-new-york:architecture";
const at = "2026-11-01T12:00:00.000Z";
const fixture = (overrides = {}) => ({
  id: "award-fixture", brandId: "luxury-columnist", opportunityId: pair,
  awardedAt: at, status: "in-progress", publicationWindow: "Nov 7–13, 2026",
  publicationStart: "2026-11-07", publicationEnd: "2026-11-13", supportingHotelIds: [],
  ...overrides,
});
async function seed(page: Page, articles = [fixture()]) {
  await page.goto("/");
  await page.evaluate(({ storageKey, articles }) => {
    localStorage.setItem(storageKey, JSON.stringify({ version: 1, articles }));
  }, { storageKey, articles });
  await page.goto("/content");
}
const header = (page: Page) => page.getByRole("navigation", { name: "Main navigation" });
const inProgress = (page: Page) => page.getByRole("tabpanel", { name: /^In progress/ });
const past = (page: Page) => page.getByRole("tabpanel", { name: /^Past activations/ });

test("interest is not an award; new awards draw attention without prototype controls", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Express interest in Architecture & Design at Aman New York" }).click();
  await page.getByRole("button", { name: "Save interest" }).click();
  await header(page).getByRole("button", { name: "My Activations", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("My Activations");
  await expect(inProgress(page).getByRole("heading", { name: "Aman New York" })).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "Past activations 0", exact: true })).toBeVisible();
  await expect(page.getByText(/prototype|simulate/i)).toHaveCount(0);
  await seed(page);
  await expect(inProgress(page).getByText("New award", { exact: true })).toBeVisible();
  await expect(header(page).getByLabel("1 new award")).toBeVisible();
  await page.reload();
  await expect(header(page).getByLabel("1 new award")).toBeVisible();
  await inProgress(page).getByRole("button", { name: "Open activation" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Aman New York · Architecture & Design");
  await expect(header(page).getByLabel("1 new award")).toHaveCount(0);
  await expect(page.locator(".aa-timing")).toContainText("Nov 7–13, 2026");
  await expect(page.locator(".aa-timing")).toContainText("Nov 13, 2026");
  await expect(page.getByText("Choose the option that best describes", { exact: false })).toHaveCount(0);
  await page.getByRole("button", { name: "← My Activations", exact: true }).click();
  await page.reload();
  await expect(inProgress(page).getByText("New award", { exact: true })).toHaveCount(0);
  await expect(page.getByText(/prototype|simulate/i)).toHaveCount(0);
  await expect(inProgress(page).getByRole("heading", { name: "Aman New York" })).toBeVisible();
});

test("a URL alone completes one article, preserves earlier hotel context, and moves it into Past activations", async ({ page }) => {
  await seed(page, [fixture({ supportingHotelIds: ["lotte-new-york-palace"] })]);
  await inProgress(page).getByRole("button", { name: "Open activation" }).click();
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  await expect(page.getByRole("radio")).toHaveCount(0);
  await expect(page.getByLabel(/title|content type|publication date|publisher/i)).toHaveCount(0);
  await expect(page.getByRole("textbox")).toHaveCount(3);
  await expect(page.getByLabel("Article launch date")).toBeVisible();
  await expect(page.locator(".aa-detail-photo")).toHaveCount(0);
  await page.getByLabel("Published article URL").fill("https://publisher.example/aman-and-lotte");
  await page.getByRole("button", { name: "Record publication" }).click();
  await expect(page.getByRole("link", { name: "Open live article" })).toHaveAttribute("href", "https://publisher.example/aman-and-lotte");
  await expect(page.getByLabel("Published article URL")).toHaveCount(0);
  await page.getByRole("button", { name: "← My Activations", exact: true }).click();
  await expect(inProgress(page).getByRole("heading", { name: "Aman New York" })).toHaveCount(0);
  await expect(past(page).getByRole("heading", { name: "Aman New York" })).toBeVisible();
  await page.reload();
  await expect(past(page).getByRole("heading", { name: "Aman New York" })).toBeVisible();
  const stored = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), storageKey);
  expect(stored.articles).toHaveLength(1);
  expect(stored.articles[0].supportingHotelIds).toEqual(["lotte-new-york-palace"]);
});

test("one article URL cannot complete a second award", async ({ page }) => {
  await seed(page, [fixture(), fixture({ id: "award-second", opportunityId: "lotte-new-york-palace:wellness" })]);
  await page.goto("/content/award-fixture");
  await page.getByLabel("Published article URL").fill("https://publisher.example/one-article");
  await page.getByRole("button", { name: "Record publication" }).click();
  await expect(page.getByRole("link", { name: "Open live article" })).toBeVisible();
  await page.goto("/content/award-second");
  await page.getByLabel("Published article URL").fill("https://publisher.example/one-article");
  await page.getByRole("button", { name: "Record publication" }).click();
  await expect(page.getByRole("alert")).toContainText("One article is one payable deliverable");
  await expect(page.getByLabel("Published article URL")).toBeVisible();
});

test("published awards allow explicit URL correction without changing the publication record date", async ({ page }) => {
  await seed(page, [fixture({ status: "published", publication: { url: "https://publisher.example/typo", recordedAt: at } })]);
  await page.goto("/content/award-fixture");
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await page.getByRole("button", { name: "Edit URL", exact: true }).click();
  await page.getByLabel("Published article URL").fill("https://publisher.example/correct");
  await page.getByRole("button", { name: "Save URL", exact: true }).click();
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("link", { name: "Open live article" })).toHaveAttribute("href", "https://publisher.example/correct");
  const stored = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), storageKey);
  expect(stored.articles[0].status).toBe("published");
  expect(stored.articles[0].publication.recordedAt).toBe(at);
});

test("optional factual checking shows review details without blocking publication or storing the draft", async ({ page }) => {
  await seed(page);
  await inProgress(page).getByRole("button", { name: "Open activation" }).click();
  await expect(page.getByRole("button", { name: "Check facts", exact: true })).toBeDisabled();
  await expect(page.getByText(/not a live service|demonstration|not AI|No factual analysis/)).toHaveCount(0);
  await page.getByLabel("Optional private draft text").fill("A private editorial draft: Aman New York opened in 2022 with 83 suites.");
  await page.getByRole("button", { name: "Check facts", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Details to confirm", exact: true })).toBeVisible();
  await expect(page.locator(".aa-factual-results")).toContainText("2022");
  await expect(page.getByRole("link", { name: "Review hotel reference" })).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain("A private editorial draft");
  await page.getByLabel("Optional private draft text").fill("Revised private draft.");
  await expect(page.getByRole("heading", { name: "Details to confirm", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(page.getByLabel("Optional private draft text")).toHaveValue("");
  await expect(page.getByRole("button", { name: "Record publication" })).toBeDisabled();
  await page.reload();
  await expect(page.getByLabel("Optional private draft text")).toHaveValue("");
  await page.getByLabel("Published article URL").fill("https://publisher.example/no-draft-required");
  await page.getByRole("button", { name: "Record publication" }).click();
  await expect(page.getByRole("link", { name: "Open live article" })).toBeVisible();
});

test("invalid URLs and failed storage writes allow retry without falsely publishing", async ({ page }) => {
  await seed(page);
  await inProgress(page).getByRole("button", { name: "Open activation" }).click();
  await page.getByLabel("Published article URL").fill("http://localhost/story");
  await page.getByRole("button", { name: "Record publication" }).click();
  await expect(page.getByRole("alert")).toContainText("public HTTP(S)");
  await page.evaluate(key => {
    const original = Storage.prototype.setItem;
    (window as unknown as { restoreStorage: () => void }).restoreStorage = () => { Storage.prototype.setItem = original; };
    Storage.prototype.setItem = function(k, value) {
      if (k === key) throw new DOMException("Blocked", "QuotaExceededError");
      return original.call(this, k, value);
    };
  }, storageKey);
  await page.getByLabel("Published article URL").fill("https://publisher.example/retry");
  await page.getByRole("button", { name: "Record publication" }).click();
  await expect(page.getByRole("alert")).toContainText("not committed");
  await expect(page.getByRole("link", { name: "Open live article" })).toHaveCount(0);
  await page.evaluate(() => (window as unknown as { restoreStorage: () => void }).restoreStorage());
  await page.getByRole("button", { name: "Record publication" }).click();
  await expect(page.getByRole("link", { name: "Open live article" })).toBeVisible();
});

test("award collections and new-award notices respect the selected publishing brand", async ({ page }) => {
  await seed(page, [fixture(), fixture({ id: "award-outdoor", brandId: "open-air-journal", opportunityId: "ventana-big-sur:adventure" }),
    fixture({ id: "award-published", opportunityId: "lotte-new-york-palace:wellness", status: "published", publication: { url: "https://publisher.example/live", recordedAt: at } })]);
  await expect(page.getByRole("tab", { name: "In progress 1", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Past activations 1", exact: true })).toBeVisible();
  await expect(inProgress(page).getByRole("heading", { name: "Aman New York" })).toBeVisible();
  await expect(inProgress(page).getByRole("heading", { name: "Ventana Big Sur" })).toHaveCount(0);
  await page.getByRole("combobox", { name: "Switch publishing brand", exact: true }).selectOption("open-air-journal");
  await expect(inProgress(page).getByRole("heading", { name: "Ventana Big Sur" })).toBeVisible();
  await expect(inProgress(page).getByRole("heading", { name: "Aman New York" })).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "Past activations 0", exact: true })).toBeVisible();
  await page.getByRole("tab", { name: /^Past activations/ }).click();
  await expect(past(page).getByRole("heading", { name: "No published activations yet." })).toBeVisible();
  await expect(header(page).getByLabel("1 new award")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("tab", { name: /^Past activations/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("combobox", { name: "Switch publishing brand", exact: true })).toHaveValue("open-air-journal");
  await page.goto("/content/award-fixture");
  await expect(page.getByRole("alert")).toContainText("not available for the selected publishing brand");
  await expect(page.getByLabel("Published article URL")).toHaveCount(0);
});

test("missing dates are flagged, and corrupt storage is neither overwritten nor shown as a successful empty collection", async ({ page }) => {
  await seed(page, [fixture({ publicationStart: "", publicationEnd: "", publicationWindow: "" })]);
  await inProgress(page).getByRole("button", { name: "Open activation" }).click();
  await expect(page.locator(".aa-timing")).toContainText("Unavailable");
  await expect(page.locator(".aa-timing")).toContainText("no replacement deadline has been inferred");
  await page.evaluate(key => localStorage.setItem(key, "{invalid"), storageKey);
  await page.goto("/content");
  await expect(page.getByRole("alert").first()).toContainText("Existing browser data has not been changed");
  expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).toBe("{invalid");
  await expect(page.getByRole("heading", { name: "No awarded work in progress." })).toHaveCount(0);
});

for (const width of [390, 768, 1280]) {
  test(`award list and URL completion fit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await seed(page);
    await expect(inProgress(page).getByRole("heading", { name: "Aman New York" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.getByRole("tab", { name: /^Past activations/ }).click();
    await expect(page.getByRole("tabpanel")).toHaveCount(1);
    await expect(page.getByRole("heading", { name: "No published activations yet." })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.getByRole("tab", { name: /^In progress/ }).click();
    await inProgress(page).getByRole("button", { name: "Open activation" }).click();
    await page.getByLabel("Published article URL").fill("https://publisher.example/mobile");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.getByRole("button", { name: "Record publication" }).click();
    await expect(page.getByRole("link", { name: "Open live article" })).toBeVisible();
  });
}

test("tabs have keyboard focus and URL history without acknowledging new awards", async ({ page }) => {
  await seed(page);
  const activeTab = page.getByRole("tab", { name: "In progress 1", exact: true });
  const pastTab = page.getByRole("tab", { name: "Past activations 0", exact: true });
  await expect(activeTab).toHaveAttribute("aria-selected", "true");
  await activeTab.focus();
  await activeTab.press("ArrowRight");
  await expect(pastTab).toBeFocused();
  await expect(pastTab).toHaveAttribute("aria-selected", "true");
  expect(await pastTab.evaluate(el => getComputedStyle(el).outlineStyle)).not.toBe("none");
  await expect(page).toHaveURL(/tab=past$/);
  await expect(page.getByRole("tabpanel")).toHaveCount(1);
  await expect(page.getByRole("tabpanel")).toHaveAttribute("aria-labelledby", await pastTab.getAttribute("id") as string);
  await expect(header(page).getByLabel("1 new award")).toBeVisible();
  await expect(page.getByLabel("1 unread awards")).toBeVisible();
  await page.reload();
  await expect(pastTab).toHaveAttribute("aria-selected", "true");
  await page.goBack();
  await expect(activeTab).toHaveAttribute("aria-selected", "true");
  await page.goForward();
  await expect(pastTab).toHaveAttribute("aria-selected", "true");
  await pastTab.focus();
  await pastTab.press("Home");
  await expect(activeTab).toBeFocused();
  await activeTab.press("End");
  await expect(pastTab).toBeFocused();
  await pastTab.press("ArrowLeft");
  await expect(activeTab).toBeFocused();
  await activeTab.press("ArrowLeft");
  await expect(pastTab).toBeFocused();
  await pastTab.press("ArrowRight");
  await expect(activeTab).toBeFocused();
  const stored = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), storageKey);
  expect(stored.articles[0].seenAt).toBeUndefined();
  await expect(inProgress(page).getByText("New award", { exact: true })).toBeVisible();
});

test("only supported tab parameters select the archive, including old and new entry links", async ({ page }) => {
  await seed(page);
  for (const path of ["/content?tab=unknown", "/content?view=workspace", "/content/new", "/content/new?tab=unknown"]) {
    await page.goto(path);
    await expect(page.getByRole("tab", { name: /^In progress/ })).toHaveAttribute("aria-selected", "true");
    await expect(inProgress(page)).toBeVisible();
    await expect(page.getByRole("tabpanel")).toHaveCount(1);
  }
  await page.goto("/content/new?tab=past");
  await expect(past(page)).toBeVisible();
  await expect(page.getByRole("heading", { name: "No published activations yet." })).toBeVisible();
});
