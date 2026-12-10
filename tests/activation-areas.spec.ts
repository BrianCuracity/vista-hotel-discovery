import { expect, test, type Page } from "@playwright/test";
const key = "curacity-content-projects-v1";
async function seed(page: Page) {
  await page.goto("/");
  await page.evaluate((key) => {
    // These tests own the legacy fixtures; unrelated demo timeline awards inflate counts.
    localStorage.removeItem("curacity-awarded-activations-v1");
    localStorage.setItem("curacity-mission-planning-v1", JSON.stringify({
      version: 1, revision: 1, hotelSetupVersion: 1, exampleTimelineVersion: 1,
      pastPublicationExamplesVersion: 1, periods: [], slots: [], definitions: [],
    }));
    sessionStorage.setItem("curacity-preview-publisher", "afar");
    const purpose = { type: "comparison", other: "" };
    const hotelIds = ["vale-estate", "juniper-farm"];
    const plan = { title: "My published article", purpose, hotelIds, expectedDate: "2027-01-01", topicId: "fine-dining", claimedPurpose: purpose, claimedHotelIds: hotelIds };
    const history = [{ status: "claimed", at: "2020-01-01T00:00:00Z" }, { status: "in-progress", at: "2020-01-02T00:00:00Z" }];
    const published = { ...plan, id: "published-own", publisherId: "afar", status: "finished", history: [...history, { status: "finished", at: "2020-01-03T00:00:00Z" }], publication: { purpose: { type: "review", other: "" }, hotelIds: ["juniper-farm"], url: "https://example.com/live", actualDate: "2020-01-03" } };
    const active = { ...plan, title: "My active piece", id: "active-own", publisherId: "afar", status: "in-progress", history };
    const draft = { id: "draft-own", publisherId: "afar", title: "My gathering idea", purpose: { type: "review", other: "" }, hotelIds: [], expectedDate: "" };
    localStorage.setItem(key, JSON.stringify({ version: 2,
      projects: [published, active, { ...published, id: "published-other", publisherId: "cnt", title: "Another publisher's article" }],
      drafts: [draft, { ...draft, id: "draft-other", publisherId: "cnt", title: "Another publisher's draft" }, { ...draft, id: "legacy", publisherId: "", title: "Older unassigned idea" }],
    }));
  }, key);
  await page.goto("/content");
}
test("Past activations preserves earlier published coverage without representing it as an award", async ({ page }) => {
  await seed(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("My Activations");
  await expect(page.getByRole("combobox", { name: "Switch publishing brand", exact: true })).toHaveCount(1);
  await expect(page.getByLabel("Filter by publisher")).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "In progress 3", exact: true })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("tab", { name: "Past activations 1", exact: true }).click();
  const area = page.getByRole("tabpanel", { name: /^Past activations/ });
  await expect(area.getByRole("heading", { name: "Juniper Farm Lodge · Topic not recorded" })).toBeVisible();
  await expect(area).toContainText("Juniper Farm Lodge");
  await expect(area).not.toContainText("The Vale Estate");
  await expect(area).toContainText("Jan 3, 2020");
  await expect(area).not.toContainText("2027");
  await expect(area.getByRole("link", { name: "Live article" })).toHaveAttribute("href", "https://example.com/live");
  await expect(area.getByText("My active piece", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Another publisher's article", { exact: true })).toHaveCount(0);
  await expect(area.getByText("Published", { exact: true })).toBeVisible();
  await expect(page.getByText(/Earlier record|Past record|Earlier work in progress|Open earlier record/)).toHaveCount(0);
  await expect(area.getByRole("heading", { name: "No published activations yet." })).toHaveCount(0);
  await area.getByRole("button", { name: "Open activation" }).click();
  await expect(page).toHaveURL(/\/content\/published-own$/);
  await page.getByRole("button", { name: "← My Activations", exact: true }).click();
  await expect(page.getByRole("tabpanel", { name: /^Past activations/ })).toBeVisible();
});
test("existing unfinished pieces behave as awarded in-progress activations", async ({ page }) => {
  await seed(page);
  await page.goto("/content?view=workspace");
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("My Activations");
  const area = page.getByRole("tabpanel", { name: /^In progress/ });
  await expect(area.getByRole("article")).toHaveCount(3);
  await expect(page.getByRole("region", { name: "Earlier saved pieces" })).toHaveCount(0);
  await expect(area.getByRole("heading", { name: "The Vale Estate · Fine Dining" })).toBeVisible();
  await expect(area.getByRole("heading", { name: "Hotel not recorded · Topic not recorded", exact: true })).toHaveCount(2);
  await expect(area.locator(".aa-card-due")).toHaveCount(3);
  await expect(area).not.toContainText("Comparison");
  await expect(area).not.toContainText("Hotel Review");
  await expect(area).toContainText("Jan 1, 2027");
  await expect(area.getByText("My published article", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Another publisher's draft", { exact: true })).toHaveCount(0);
  await expect(area.getByText("Read-only", { exact: true })).toHaveCount(0);
  await expect(area.getByRole("button", { name: "Open activation", exact: true })).toHaveCount(3);
  await expect(area.getByText("New award", { exact: true })).toHaveCount(0);
  await area.locator("article").filter({ has: page.getByRole("heading", { name: "The Vale Estate · Fine Dining", exact: true }) }).getByRole("button", { name: "Open activation" }).click();
  await expect(page).toHaveURL(/\/content\/active-own$/);
});

test("saved draft access and both tab counts survive selected brand changes without changing saved data", async ({ page }) => {
  await seed(page);
  const before = await page.evaluate(key => localStorage.getItem(key), key);
  await page.getByRole("combobox", { name: "Switch publishing brand", exact: true }).selectOption("open-air-journal");
  await expect(page.getByRole("tab", { name: "In progress 3", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Past activations 1", exact: true })).toBeVisible();
  const draft = page.getByRole("article").filter({ has: page.getByRole("heading", { name: "Hotel not recorded · Topic not recorded", exact: true }) }).first();
  await draft.getByRole("button", { name: "Open activation" }).click();
  await expect(page).toHaveURL(/\/content\/new\?draft=draft-own$/);
  await expect(page.getByLabel("Published article URL")).toBeVisible();
  await expect(page.getByLabel("Optional private draft text")).toBeVisible();
  await expect(page.getByRole("radio")).toHaveCount(0);
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(before);
});
test("new entry has no purpose questionnaire or automatic drafts; missing identity hides earlier records", async ({ page }) => {
  await seed(page);
  const before = await page.evaluate(key => localStorage.getItem(key), key);
  await page.goto("/content/new");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("My Activations");
  await expect(page.getByRole("radio")).toHaveCount(0);
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(before);
  await page.evaluate(() => sessionStorage.setItem("curacity-preview-publisher", "unknown"));
  await page.goto("/content");
  await expect(page.getByRole("alert").filter({ hasText: "publisher profile is unavailable" })).toBeVisible();
  await expect(page.getByText("My published article", { exact: true })).toHaveCount(0);
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(before);
});

test("existing in-progress activation can publish with only a URL and enter Past activations", async ({ page }) => {
  await seed(page);
  const before = await page.evaluate(key => localStorage.getItem(key), key);
  await page.goto("/content/active-own");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("The Vale Estate · Fine Dining");
  await expect(page.locator("main")).toContainText("Jan 1, 2027");
  await expect(page.getByLabel("Optional private draft text")).toBeVisible();
  await page.getByLabel("Published article URL").fill("https://publication.example/newly-published");
  await page.getByRole("button", { name: "Record publication" }).click();
  await expect(page.getByRole("link", { name: "Open live article" })).toHaveAttribute("href", "https://publication.example/newly-published");
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await page.getByRole("button", { name: "← My Activations", exact: true }).click();
  await expect(page.getByRole("tab", { name: "Past activations 2", exact: true })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tab", { name: "In progress 2", exact: true })).toBeVisible();
  await expect(page.getByRole("tabpanel").getByRole("heading", { name: "The Vale Estate · Fine Dining" })).toBeVisible();
  const after = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), key);
  const original = JSON.parse(before!);
  expect(after.projects[0]).toEqual(original.projects[0]);
  expect(after.projects[1]).toEqual({ ...original.projects[1], delivery: expect.objectContaining({ url: "https://publication.example/newly-published" }) });
  expect(await page.evaluate(() => localStorage.getItem("curacity-awarded-activations-v1"))).toBeNull();
});

test("direct old URLs use delivery controls, inaccessible owners stay hidden, and opening creates nothing", async ({ page }) => {
  await seed(page);
  const before = await page.evaluate(key => localStorage.getItem(key), key);
  for (const [path, title] of [
    ["/content/new?draft=draft-own", "Hotel not recorded · Topic not recorded"],
    ["/content/new?draft=active-own", "The Vale Estate · Fine Dining"],
    ["/content/new?draft=legacy", "Hotel not recorded · Topic not recorded"],
    ["/content/published-own", "Juniper Farm Lodge · Topic not recorded"],
  ]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    await expect(page.getByRole("textbox")).toHaveCount(path.includes("published-own") ? 0 : 2);
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expect(page.getByText("Gathering hotels", { exact: true })).toHaveCount(0);
  }
  for (const path of ["/content/new?draft=draft-other", "/content/published-other", "/content/unknown", "/content/new?draft=unknown"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("This activation is unavailable.");
    await expect(page.getByText(/Another publisher's/)).toHaveCount(0);
    await expect(page.getByRole("textbox")).toHaveCount(0);
  }
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(before);
  expect(await page.evaluate(() => localStorage.getItem("curacity-awarded-activations-v1"))).toBeNull();
});

test("past activation stays view-only until Edit URL, supports cancel, validation and correction", async ({ page }) => {
  await seed(page);
  await page.goto("/content/published-own");
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await page.getByRole("button", { name: "Edit URL", exact: true }).click();
  await page.getByLabel("Published article URL").fill("https://publication.example/discard");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByRole("link", { name: "Open live article" })).toHaveAttribute("href", "https://example.com/live");
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await page.getByRole("button", { name: "Edit URL", exact: true }).click();
  await page.getByLabel("Published article URL").fill("http://localhost/story");
  await page.getByRole("button", { name: "Save URL", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("public HTTP(S)");
  await page.getByLabel("Published article URL").fill("https://publication.example/corrected");
  await page.getByRole("button", { name: "Save URL", exact: true }).click();
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("link", { name: "Open live article" })).toHaveAttribute("href", "https://publication.example/corrected");
  await expect(page.getByText("Published Jan 3, 2020", { exact: true })).toBeVisible();
});

test("Atelier activation has one hotel, the requested Nov 23 deadline and a Discover-style placard", async ({ page }) => {
  await seed(page);
  await page.evaluate(key => {
    const state = JSON.parse(localStorage.getItem(key)!);
    state.projects = [];
    state.drafts = [{
      id: "atelier-example", publisherId: "afar", title: "", purpose: { type: "comparison", other: "" },
      hotelIds: ["atelier-no-8", "mercer-house"], topicId: "architecture", expectedDate: "",
    }];
    localStorage.setItem(key, JSON.stringify(state));
  }, key);
  await page.goto("/content");
  const card = page.getByRole("article").filter({ has: page.getByRole("heading", { name: "Atelier No. 8 · Architecture & Design", exact: true }) });
  await expect(card).toContainText("Nov 23, 2026");
  await expect(card).not.toContainText("The Mercer House");
  await expect(card.getByRole("img")).toBeVisible();
  await expect(card).toContainText("What stands out");
  for (const width of [390, 768, 1280]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.screenshot({ path: "generated-artifacts/activation-placard-desktop.png", fullPage: true });
  await card.getByRole("button", { name: "Open activation" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Atelier No. 8 · Architecture & Design");
  await expect(page.locator("main")).toContainText("Nov 23, 2026");
  await expect(page.locator("main")).not.toContainText("The Mercer House");
  await expect(page.getByLabel("Published article URL")).toBeVisible();
  await expect(page.getByLabel("Optional private draft text")).toBeVisible();
  await page.getByLabel("Optional private draft text").fill("Atelier No. 8 opened in 1998 with 24 rooms.");
  await page.getByRole("button", { name: "Check facts", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Details to confirm", exact: true })).toBeVisible();
  await expect(page.locator(".aa-factual-results")).toContainText("1998");
  await page.screenshot({ path: "generated-artifacts/activation-factual-check.png", fullPage: true });
});

for (const width of [390, 768, 1280]) {
  test(`delivery and view-only published records fit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await seed(page);
    await page.goto("/content/active-own");
    await expect(page.getByLabel("Published article URL")).toBeVisible();
    await expect(page.getByLabel("Optional private draft text")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (width === 1280) await page.screenshot({ path: "generated-artifacts/activation-delivery-desktop.png", fullPage: true });
    await page.goto("/content/published-own");
    await expect(page.getByRole("link", { name: "Open live article" })).toHaveAttribute("href", "https://example.com/live");
    await expect(page.getByText("Published Jan 3, 2020", { exact: true })).toBeVisible();
    await expect(page.getByRole("textbox")).toHaveCount(0);
    await page.getByRole("button", { name: "Edit URL", exact: true }).click();
    await expect(page.getByLabel("Published article URL")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
