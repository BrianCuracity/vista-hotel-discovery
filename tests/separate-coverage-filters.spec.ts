import { expect, test, type Page } from "@playwright/test";

const key = "curacity-content-projects-v1";
const savedKey = "curacity-discovery-saved-hotels";
async function seed(page: Page) {
  await page.goto("/");
  await page.evaluate(({ key, savedKey }) => {
    localStorage.clear();
    sessionStorage.clear();
    sessionStorage.setItem("curacity-preview-publisher", "cnt");
    const project = (id: string, hotel: string, finished: boolean, publisherId = "cnt") => ({
      id, publisherId, title: id, purpose: { type: "review", other: "" },
      hotelIds: [hotel], claimedHotelIds: [hotel], claimedPurpose: { type: "review", other: "" },
      expectedDate: "2020-01-01", status: finished ? "finished" : "in-progress",
      history: [
        { status: "claimed", at: "2020-01-01T00:00:00Z" },
        { status: "in-progress", at: "2020-01-02T00:00:00Z" },
        ...(finished ? [{ status: "finished", at: "2020-01-03T00:00:00Z" }] : []),
      ],
      ...(finished ? { publication: { purpose: { type: "review", other: "" }, hotelIds: [hotel], actualDate: "2020-01-01", url: `https://example.com/${id}` } } : {}),
    });
    localStorage.setItem(key, JSON.stringify({ version: 2, drafts: [], projects: [
      project("published-only", "mercer-house", true),
      project("active-only", "vale-estate", false),
      project("both-published", "tideglass", true),
      project("both-active", "tideglass", false),
      project("other-publisher-active", "bowery-archive", false, "afar"),
    ] }));
    localStorage.setItem(savedKey, JSON.stringify(["mercer-house", "vale-estate", "tideglass", "bowery-archive"]));
  }, { key, savedKey });
  await page.reload();
}

test("one filter hides active and published hotels and persists through PDP navigation", async ({ page }) => {
  await seed(page);
  for (const width of [390, 820, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/discover");
    const filter = page.getByLabel("Hide hotels in active or published content", { exact: true });
    const hotel = (name: string) => page.getByRole("button", { name: `View ${name}`, exact: true });
    await expect(filter).toHaveCount(1);
    await expect(page.getByRole("checkbox")).toHaveCount(1);
    await expect(filter).not.toBeChecked();
    await filter.check();
    await expect(hotel("The Mercer House")).toHaveCount(0);
    await expect(hotel("The Vale Estate")).toHaveCount(0);
    await expect(hotel("Tideglass Miami")).toHaveCount(0);
    await expect(hotel("The Bowery Archive")).toBeVisible();
    await hotel("The Bowery Archive").click();
    expect(new URL(page.url()).searchParams.has("hideActive")).toBe(false);
    expect(new URL(page.url()).searchParams.get("hideCovered")).toBe("1");
    await page.getByRole("button", { name: "Back to hotels" }).click();
    await expect(filter).toBeChecked();
    await page.reload();
    await expect(filter).toBeChecked();
    await page.getByRole("combobox", { name: "Filter by topic" }).selectOption("fine-dining");
    await expect(filter).toBeChecked();
    await filter.uncheck();
    await expect(hotel("The Mercer House")).toBeVisible();
    await expect(hotel("The Vale Estate")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("active-only hotel is hidden in an exact search and can be restored without clearing the search", async ({ page }) => {
  await seed(page);
  await page.goto("/discover?hotel=vale-estate");
  await page.getByLabel("Hide hotels in active or published content", { exact: true }).check();
  await expect(page.locator(".hd-result")).toHaveCount(0);
  await page.getByRole("button", { name: "Show all hotels", exact: true }).click();
  await expect(page.getByRole("button", { name: "View The Vale Estate", exact: true })).toBeVisible();
  expect(new URL(page.url()).searchParams.get("hotel")).toBe("vale-estate");
  await expect(page.getByLabel("Hide hotels in active or published content", { exact: true })).not.toBeChecked();
});

test("all coverage categories stay selectable in Saved; legacy hide links do not change bookmarks or history", async ({ page }) => {
  await seed(page);
  const before = await page.evaluate(({ key, savedKey }) => [localStorage.getItem(key), localStorage.getItem(savedKey)], { key, savedKey });
  for (const legacy of ["hideCovered=1", "hideActive=1", "hideCovered=1&hideActive=1"]) {
    const width = legacy === "hideCovered=1" ? 390 : legacy === "hideActive=1" ? 820 : 1440;
    await page.setViewportSize({ width, height: 1100 });
    await page.goto(`/saved?view=all&${legacy}`);
    await expect(page.getByLabel("Hide hotels in active or published content", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Show all hotels", exact: true })).toHaveCount(0);
    await expect(page.locator(".hd-saved-meta")).toHaveText("4 saved hotels");
    await expect(page.locator(".hd-result")).toHaveCount(4);
    await expect(page.locator(".hd-coverage-badge")).toHaveCount(2);
    await expect(page.locator(".hd-active-badge")).toHaveCount(2);
    const published = page.locator(".hd-result").filter({ has: page.getByRole("button", { name: "View The Mercer House", exact: true }) });
    await published.getByText("View coverage history", { exact: true }).click();
    await expect(published.getByRole("link", { name: /Read article/ })).toHaveAttribute("href", "https://example.com/published-only");
    const active = page.locator(".hd-result").filter({ has: page.getByRole("button", { name: "View The Vale Estate", exact: true }) });
    await active.getByText("View active piece history", { exact: true }).click();
    await expect(active.getByRole("link", { name: /View project/ })).toHaveAttribute("href", "/content/active-only");
    await page.getByRole("button", { name: "Start a piece", exact: true }).click();
    for (const name of ["The Mercer House", "The Vale Estate", "Tideglass Miami", "The Bowery Archive"]) {
      await page.getByLabel(`Select ${name}`, { exact: true }).check();
    }
    await expect(page.locator(".hd-selected-count")).toHaveText("4 selected");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `generated-artifacts/saved-coverage-${width}.png` });
    await page.reload();
    await expect(page.locator(".hd-selected-count")).toHaveText("4 selected");
    await page.getByRole("button", { name: "View Tideglass Miami", exact: true }).click();
    expect(new URL(page.url()).searchParams.has("hideCovered")).toBe(false);
    expect(new URL(page.url()).searchParams.has("hideActive")).toBe(false);
    expect(new URL(page.url()).searchParams.get("savedReturn")).not.toMatch(/hideCovered|hideActive/);
    await page.getByRole("button", { name: "Back to Saved Hotels" }).click();
    await expect(page.locator(".hd-selected-count")).toHaveText("4 selected");
    await page.getByRole("button", { name: "Continue with selected hotels" }).click();
    expect(new URL(page.url()).searchParams.getAll("hotel")).toEqual(["mercer-house", "vale-estate", "tideglass", "bowery-archive"]);
    await expect(page.locator(".hd-piece-reminder")).toHaveCount(4);
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(page).toHaveURL(/\/saved\?view=all$/);
  }
  expect(await page.evaluate(({ key, savedKey }) => [localStorage.getItem(key), localStorage.getItem(savedKey)], { key, savedKey })).toEqual(before);
});

test("coverage does not change adaptive groups or restore hide settings on older Saved PDP links", async ({ page }) => {
  await seed(page);
  await page.goto("/saved?hideActive=1");
  await expect(page.getByRole("button", { name: "By destination", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("region", { name: "New York City group", exact: true })).toBeVisible();
  await page.goto(`/hotels/mercer-house?${new URLSearchParams({ topic: "fine-dining", hideCovered: "1", savedReturn: "/saved?view=topic&group=fine-dining&hideActive=1" })}`);
  await expect(page.getByRole("button", { name: "View The Vale Estate", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "View The Vale Estate", exact: true }).click();
  expect(new URL(page.url()).searchParams.has("hideCovered")).toBe(false);
  expect(new URL(page.url()).searchParams.get("savedReturn")).toBe("/saved?view=topic&group=fine-dining");
  await page.getByRole("button", { name: "Back to Saved Hotels" }).click();
  await expect(page.getByRole("button", { name: "By topic", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("older content starter return links keep covered hotels and sanitize cancellation and draft return context", async ({ page }) => {
  await seed(page);
  for (const legacy of ["hideCovered", "hideActive"]) {
    const returnTo = `/saved?view=topic&group=wellness&${legacy}=1`;
    await page.goto(`/content/new?${new URLSearchParams([["hotel", "mercer-house"], ["hotel", "tideglass"], ["returnTo", returnTo]])}`);
    await expect(page.locator(".hd-piece-reminder")).toHaveCount(2);
    await expect(page.getByText(/Unsaved hotels were removed/)).toHaveCount(0);
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(page).toHaveURL(/\/saved\?view=topic&group=wellness$/);
    await page.goto(`/content/new?${new URLSearchParams([["hotel", "mercer-house"], ["hotel", "tideglass"], ["returnTo", returnTo]])}`);
    await page.getByRole("radio", { name: /^Comparison/ }).check();
    await page.getByRole("button", { name: "Create piece idea" }).click();
    expect(new URL(page.url()).searchParams.get("returnTo")).toBe("/saved?view=topic&group=wellness");
  }
  const state = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), key);
  expect(state.drafts).toHaveLength(2);
  for (const draft of state.drafts) expect(draft.hotelIds).toEqual(["mercer-house", "tideglass"]);
  expect(state.projects).toHaveLength(5);
});

test("legacy filter links combine both categories and react to cross-tab edits and unavailable history", async ({ page, context }) => {
  await seed(page);
  await page.goto("/discover?hideActive=1");
  await expect(page.getByRole("button", { name: "View The Mercer House", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "View The Vale Estate", exact: true })).toHaveCount(0);
  await page.getByLabel("Hide hotels in active or published content", { exact: true }).uncheck();
  expect(new URL(page.url()).searchParams.has("hideActive")).toBe(false);
  await expect(page.getByRole("button", { name: "View The Mercer House", exact: true })).toBeVisible();
  await page.goto("/discover?hotel=vale-estate&hideCovered=1");
  await expect(page.locator(".hd-result")).toHaveCount(0);
  await page.goto("/discover?hotel=vale-estate&hideActive=1");
  await expect(page.getByLabel("Hide hotels in active or published content", { exact: true })).toBeChecked();
  await expect(page.locator(".hd-result")).toHaveCount(0);
  const other = await context.newPage();
  await other.goto("/");
  await other.evaluate((key) => {
    const state = JSON.parse(localStorage.getItem(key)!);
    state.projects.find((piece: { id: string }) => piece.id === "active-only").hotelIds = ["alpine-still"];
    localStorage.setItem(key, JSON.stringify(state));
  }, key);
  await expect(page.getByRole("button", { name: "View The Vale Estate", exact: true })).toBeVisible();
  await other.evaluate((key) => localStorage.setItem(key, "{broken"), key);
  await expect(page.getByLabel("Hide hotels in active or published content", { exact: true })).toBeDisabled();
  await expect(page.getByRole("button", { name: "View The Vale Estate", exact: true })).toBeVisible();
  await other.close();
});
