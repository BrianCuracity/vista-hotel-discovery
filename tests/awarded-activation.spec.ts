import { expect, test, type Page } from "@playwright/test";

const key = "curacity-demo-award-articles-v1";
const interestKey = "curacity-curated-interest-v1";
const contentKey = "curacity-content-projects-v1";
const walker = "walker-hotel-greenwich-village:fine-dining";
const aman = "aman-new-york:architecture";

async function seed(page: Page) {
  await page.goto("/");
  await page.evaluate(({ interestKey, walker, aman }) => {
    localStorage.setItem(interestKey, JSON.stringify({ "luxury-columnist": [walker, aman], "open-air-journal": ["ventana-big-sur:adventure"] }));
    localStorage.setItem("curacity-curated-active-brand", "luxury-columnist");
  }, { interestKey, walker, aman });
  await page.goto("/content/new");
}
async function award(page: Page, hotel = "Walker Hotel") {
  await page.getByRole("radio", { name: new RegExp(hotel) }).check();
  await page.getByRole("button", { name: "Simulate Curacity award", exact: true }).click();
  await expect(page).toHaveURL(/\/content\/award-/);
}
async function begin(page: Page) {
  await page.getByRole("button", { name: "Open award and mark in progress" }).click();
  await expect(page.getByLabel("Published article URL")).toBeVisible();
}

test("interest never awards; explicit demo persists dates, notification, and URL-only completion", async ({ page }) => {
  await seed(page);
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBeNull();
  await expect(page.getByRole("radio")).toHaveCount(2);
  await award(page);
  await expect(page.locator(".award-notification")).toContainText("Simulated Curacity award");
  await expect(page.locator(".award-status")).toHaveText("Awarded");
  await expect(page.getByText("Final due", { exact: true })).toBeVisible();
  const original = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).articles[0], key);
  await page.reload();
  await expect(page.locator(".award-notification")).toBeVisible();
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).articles[0], key)).toEqual(original);
  await page.getByRole("button", { name: "View hotel topic" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Walker Hotel Greenwich Village");
  await page.locator(".award-notification").getByRole("button", { name: "View award" }).click();
  await begin(page);
  await expect(page.locator(".award-notification")).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".award-status")).toHaveText("In progress");
  await expect(page.getByLabel("Published article URL")).toBeVisible();
  await expect(page.getByRole("radio")).toHaveCount(0);
  await expect(page.getByLabel(/title|purpose|content type/i)).toHaveCount(0);
  await page.getByLabel("Published article URL").fill("http://127.0.0.1/private");
  await page.getByRole("button", { name: "Record URL", exact: true }).click();
  await expect(page.getByText(/Enter a public HTTP/)).toBeVisible();
  await expect(page.getByLabel("Published article URL")).toHaveValue("http://127.0.0.1/private");
  await page.getByLabel("Published article URL").fill("https://travel-publisher.com/our-hotel-story");
  await page.getByRole("button", { name: "Record URL", exact: true }).click();
  await expect(page.getByRole("link", { name: "Open live article" })).toHaveAttribute("href", "https://travel-publisher.com/our-hotel-story");
  await expect(page.getByRole("button", { name: "Record URL", exact: true })).toHaveCount(0);
  await page.goto("/content");
  await expect(page.getByRole("button", { name: "Open Fine Dining award" })).toBeVisible();
  await page.getByRole("button", { name: /My Activation Workspace/ }).click();
  await expect(page.getByRole("button", { name: "Open Fine Dining award" })).toHaveCount(0);
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).articles.length, key)).toBe(1);
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!)["luxury-columnist"].length, interestKey)).toBe(2);
});

test("duplicate article cannot complete another independent award, even after repeated submission", async ({ page }) => {
  await seed(page);
  await award(page);
  await begin(page);
  await page.getByLabel("Published article URL").fill("https://travel-publisher.com/story");
  await page.getByRole("button", { name: "Record URL", exact: true }).dblclick();
  await expect(page.getByRole("link", { name: "Open live article" })).toBeVisible();
  await page.goto("/content/new");
  await expect(page.getByRole("radio")).toHaveCount(1);
  await award(page, "Aman New York");
  await begin(page);
  await page.getByLabel("Published article URL").fill("http://www.travel-publisher.com/story/?utm_source=demo#hotel");
  await page.getByRole("button", { name: "Record URL", exact: true }).click();
  await expect(page.getByText(/This article URL is already recorded/)).toBeVisible();
  const articles = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).articles, key);
  expect(articles.map((item: { status: string }) => item.status)).toEqual(["published", "in-progress"]);
  await expect(page.getByLabel("Published article URL")).not.toBeEmpty();
});

test("awards and notifications are scoped to both publisher and brand", async ({ page }) => {
  await seed(page);
  await award(page);
  const path = new URL(page.url()).pathname;
  await page.goto("/");
  await page.getByLabel("Switch publishing brand").selectOption("open-air-journal");
  await expect(page.locator(".award-notification")).toHaveCount(0);
  await page.goto(path);
  await expect(page.getByRole("heading", { name: "This award is unavailable." })).toBeVisible();
  await page.goto("/");
  await page.getByLabel("Switch publishing brand").selectOption("luxury-columnist");
  await expect(page.locator(".award-notification")).toBeVisible();
  await page.evaluate(() => sessionStorage.setItem("curacity-preview-publisher", "afar"));
  await page.goto(path);
  await expect(page.locator(".award-notification")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "This award is unavailable." })).toBeVisible();
  await page.evaluate(() => sessionStorage.setItem("curacity-preview-publisher", "cnt"));
  await page.reload();
  await expect(page.locator(".award-status")).toHaveText("Awarded");
});

test("legacy drafts and published history remain readable and unchanged", async ({ page }) => {
  await seed(page);
  const raw = await page.evaluate(contentKey => {
    const purpose = { type: "review", other: "" };
    const hotelIds = ["mercer-house"];
    const draft = { id: "earlier-idea", publisherId: "cnt", title: "Earlier draft", purpose, hotelIds, expectedDate: "" };
    const project = {
      id: "earlier-publication", publisherId: "cnt", title: "Earlier article", purpose, hotelIds, expectedDate: "2026-01-01",
      claimedPurpose: purpose, claimedHotelIds: hotelIds, status: "finished",
      history: [{ status: "claimed", at: "2026-01-01T00:00:00Z" }, { status: "in-progress", at: "2026-01-02T00:00:00Z" }, { status: "finished", at: "2026-01-03T00:00:00Z" }],
      publication: { purpose, hotelIds, actualDate: "2026-01-03", url: "https://travel-publisher.com/legacy" },
    };
    const raw = JSON.stringify({ version: 2, drafts: [draft], projects: [project] });
    localStorage.setItem(contentKey, raw);
    return raw;
  }, contentKey);
  await page.reload();
  await award(page);
  await begin(page);
  await page.getByLabel("Published article URL").fill("https://travel-publisher.com/legacy");
  await page.getByRole("button", { name: "Record URL", exact: true }).click();
  await expect(page.getByText(/This article URL is already recorded/)).toBeVisible();
  await page.getByLabel("Published article URL").fill("https://travel-publisher.com/new");
  await page.getByRole("button", { name: "Record URL", exact: true }).click();
  await page.goto("/content");
  await expect(page.getByText("Earlier article", { exact: true })).toBeVisible();
  await page.goto("/content?view=workspace");
  await expect(page.getByRole("heading", { name: "Earlier draft" })).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), contentKey)).toBe(raw);
});

test("failed saves and stale-tab actions do not commit or duplicate awards", async ({ page, context }) => {
  await seed(page);
  await page.evaluate(key => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key) throw new DOMException("full", "QuotaExceededError");
      return original.call(this, name, value);
    };
  }, key);
  await page.getByRole("radio", { name: /Walker Hotel/ }).check();
  await page.getByRole("button", { name: "Simulate Curacity award", exact: true }).click();
  await expect(page.getByText(/Your browser could not save this award change/)).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBeNull();
  await page.reload();
  await award(page);
  const path = new URL(page.url()).pathname;
  const second = await context.newPage();
  await second.goto(path);
  await begin(page);
  await expect(second.locator(".award-status")).toHaveText("In progress");
  await expect(second.locator(".award-notification")).toHaveCount(0);
  await second.reload();
  expect(await second.evaluate(key => JSON.parse(localStorage.getItem(key)!).articles.length, key)).toBe(1);
});

test("corrupt award storage is preserved and blocks the demo", async ({ page }) => {
  await seed(page);
  await page.evaluate(key => localStorage.setItem(key, "{bad-data"), key);
  await page.reload();
  await expect(page.getByText(/Existing data has not been overwritten/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Simulate Curacity award", exact: true })).toBeDisabled();
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe("{bad-data");
});

for (const width of [390, 768, 1440]) {
  test(`award entry, workspace and detail fit ${width}px screens`, async ({ page }) => {
    await page.setViewportSize({ width, height: 950 });
    await seed(page);
    const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await fits();
    await award(page);
    await fits();
    await begin(page);
    await fits();
    await page.goto("/content?view=workspace");
    await expect(page.getByRole("button", { name: "Open Fine Dining award" })).toBeVisible();
    await fits();
  });
}
