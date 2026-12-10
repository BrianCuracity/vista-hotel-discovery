import { expect, test } from "@playwright/test";

const key = "curacity-content-projects-v1";
async function seed(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.evaluate((storageKey) => {
    const today = new Date();
    today.setDate(today.getDate() - 14);
    const publishedDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const purpose = { type: "review", other: "" };
    const project = (id: string, publisherId: string, hotelIds: string[], finished: boolean, title = "") => ({
      id, publisherId, title, purpose, hotelIds, expectedDate: "2020-10-10",
      claimedPurpose: purpose, claimedHotelIds: hotelIds,
      status: finished ? "finished" : "claimed",
      history: [{ status: "claimed", at: "2020-01-01T00:00:00Z" }, ...(finished ? [{ status: "in-progress", at: "2020-01-02T00:00:00Z" }, { status: "finished", at: "2020-01-03T00:00:00Z" }] : [])],
      ...(finished ? { publication: { purpose, hotelIds, actualDate: publishedDate, url: `https://example.com/${id}` } } : {}),
    });
    localStorage.setItem(storageKey, JSON.stringify({
      version: 2, drafts: [{ id: "unclaimed", publisherId: "", title: "", purpose: { type: "", other: "" }, hotelIds: ["bowery-archive"], expectedDate: "" }],
      projects: [
        { ...project("published-one", "cnt", ["mercer-house"], true), hotelIds: ["tideglass"], claimedHotelIds: ["tideglass"] },
        { ...project("published-two", "cnt", ["mercer-house"], true, "Another angle"), publication: { purpose: { type: "feature", other: "" }, hotelIds: ["mercer-house"], actualDate: "2020-01-01", url: "https://example.com/older" } },
        project("active", "cnt", ["mercer-house"], false, "An unfinished story"),
        project("other-publisher", "afar", ["bowery-archive"], true, "Private to AFAR"),
      ],
    }));
    localStorage.setItem("curacity-discovery-saved-hotels", JSON.stringify(["mercer-house", "bowery-archive"]));
  }, key);
  await page.reload();
}

test("publisher history, filters, reminders and responsive heart stay separate", async ({ page }) => {
  await seed(page);
  for (const width of [390, 820, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/discover?topic=fine-dining");
    const card = page.locator(".hd-result").filter({ has: page.getByRole("button", { name: "View The Mercer House", exact: true }) });
    await expect(card.getByText("Covered 2 weeks ago")).toBeVisible();
    await expect(card.getByText("In an active piece", { exact: true })).toBeVisible();
    const heart = await card.locator(".hd-card-save").boundingBox();
    const badge = await card.locator(".hd-coverage-badge").boundingBox();
    expect(heart && badge && (badge.y >= heart.y + heart.height || badge.x + badge.width <= heart.x)).toBeTruthy();
    await card.getByText("View coverage history").click();
    await expect(card.getByText("Another angle")).toBeVisible();
    await expect(card.getByText("Hotel Review · The Mercer House")).toBeVisible();
    await expect(card.getByRole("link", { name: "Read article" })).toHaveCount(2);
    await expect(card.getByRole("link", { name: "View project" })).toHaveAttribute("href", "/content/active");
    if (width === 390) await page.screenshot({ path: "generated-artifacts/coverage-phone.png", fullPage: true });
    await page.getByLabel("Hide hotels in active or published content").check();
    await expect(card).toHaveCount(0);
    await expect(page.getByRole("combobox", { name: "Filter by topic" })).toHaveValue("fine-dining");
    await page.getByRole("combobox", { name: "Filter by destination" }).selectOption("new-york-city");
    await expect(page.getByLabel("Hide hotels in active or published content")).toBeChecked();
    await page.reload();
    await expect(page.getByLabel("Hide hotels in active or published content")).toBeChecked();
    await page.getByRole("combobox", { name: "Filter by topic" }).selectOption("wellness");
    await page.getByRole("combobox", { name: "Filter by destination" }).selectOption("new-york-city");
    await expect(page.getByLabel("Hide hotels in active or published content")).toBeChecked();
    await page.getByLabel("Hide hotels in active or published content").uncheck();
    await page.goto("/hotels/mercer-house?topic=wellness");
    await expect(page.locator(".hd-hotel-heading .hd-coverage-badge")).toBeVisible();
    await expect(page.getByRole("heading", { name: /Why this hotel stands out for Wellness/ })).toBeVisible();
    await expect(page.locator(".hd-related-section .hd-result").first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.goto("/saved");
  await expect(page.getByLabel("Hide hotels in active or published content")).toHaveCount(0);
  await expect(page.locator(".hd-saved-meta")).toHaveText("2 saved hotels");
  await page.getByRole("button", { name: "Start a piece", exact: true }).click();
  await page.getByRole("checkbox", { name: "Select The Bowery Archive" }).check();
  await expect(page.getByRole("checkbox", { name: "Select The Bowery Archive" })).toBeChecked();
  await page.getByRole("checkbox", { name: "Select The Mercer House" }).check();
  await page.getByRole("button", { name: "Continue with selected hotels" }).click();
  await expect(page.getByText("Previously covered. You can still continue", { exact: false })).toBeVisible();
  await expect(page.getByText("The Bowery Archive", { exact: true }).first()).toBeVisible();
  await page.getByRole("radio", { name: /^Comparison/ }).check();
  await page.getByRole("button", { name: "Create piece idea" }).click();
  await expect(page.getByText("Previously covered. You can still continue", { exact: false }).first()).toBeVisible();
});

test("unavailable history never claims absence and another publisher cannot see records", async ({ page }) => {
  await seed(page);
  await page.evaluate(() => { sessionStorage.setItem("curacity-preview-publisher", "afar"); });
  await page.reload();
  await page.goto("/hotels/mercer-house");
  await expect(page.getByText("Covered 2 weeks ago")).toHaveCount(0);
  await page.goto("/hotels/bowery-archive");
  await expect(page.locator(".hd-hotel-heading .hd-coverage-badge")).toBeVisible();
  await page.evaluate(() => sessionStorage.setItem("curacity-preview-publisher", "unknown"));
  await page.reload();
  await expect(page.locator(".hd-hotel-heading").getByText(/Coverage history unavailable in this browser preview/)).toBeVisible();
  await page.goto("/discover");
  await expect(page.getByLabel("Hide hotels in active or published content")).toBeDisabled();
  await page.evaluate((storageKey) => { sessionStorage.removeItem("curacity-preview-publisher"); localStorage.setItem(storageKey, "{broken"); }, key);
  await page.reload();
  await expect(page.getByText(/Stored content-project data is invalid/)).toBeVisible();
  await expect(page.getByLabel("Hide hotels in active or published content")).toBeDisabled();
});

test("cross-tab publication and plan edits refresh coverage without touching saves", async ({ page, context }) => {
  await seed(page);
  await page.goto("/discover?hotel=bowery-archive");
  const other = await context.newPage();
  await other.goto("/");
  await other.evaluate((storageKey) => {
    const state = JSON.parse(localStorage.getItem(storageKey)!);
    state.projects.push({
      ...state.projects[2], id: "new-active", publisherId: "cnt", hotelIds: ["bowery-archive"],
      claimedHotelIds: ["bowery-archive"], title: "New work",
    });
    localStorage.setItem(storageKey, JSON.stringify(state));
  }, key);
  await expect(page.locator(".hd-result").getByText("In an active piece", { exact: true })).toBeVisible();
  await other.evaluate((storageKey) => {
    const state = JSON.parse(localStorage.getItem(storageKey)!);
    const active = state.projects.find((project: { id: string }) => project.id === "new-active");
    active.hotelIds = ["tideglass"];
    localStorage.setItem(storageKey, JSON.stringify(state));
  }, key);
  await expect(page.locator(".hd-result").getByText("In an active piece", { exact: true })).toHaveCount(0);
  await other.evaluate((storageKey) => {
    const state = JSON.parse(localStorage.getItem(storageKey)!);
    const active = state.projects.find((project: { id: string }) => project.id === "new-active");
    active.status = "finished";
    active.history.push({ status: "in-progress", at: "2020-01-02T00:00:00Z" }, { status: "finished", at: "2020-01-03T00:00:00Z" });
    active.publication = { purpose: active.purpose, hotelIds: ["bowery-archive"], actualDate: "2020-01-01", url: "https://example.com/new" };
    localStorage.setItem(storageKey, JSON.stringify(state));
  }, key);
  await expect(page.locator(".hd-result").getByText(/Covered \d+ years ago/)).toBeVisible();
  await page.getByLabel("Hide hotels in active or published content").check();
  await expect(page.getByRole("heading", { name: "No hotels on this trail yet." })).toBeVisible();
  await page.getByRole("button", { name: "Show all hotels" }).click();
  await expect(page.locator(".hd-result")).toHaveCount(1);
  await other.close();
});
