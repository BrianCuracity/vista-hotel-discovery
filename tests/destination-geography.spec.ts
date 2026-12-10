import { expect, test, type Page } from "@playwright/test";

const collection = (page: Page) => page.locator("#discovery-collection");
const headings = (page: Page) => collection(page).getByRole("heading", { level: 2 });
const tile = (page: Page, name: string) => collection(page).getByRole("button").filter({ has: page.getByRole("heading", { name, exact: true }) });
const rail = (page: Page) => page.getByRole("complementary", { name: "Explore by region" });
async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
}

for (const width of [390, 768, 1440]) {
  test(`geographic browsing and broader searches work at ${width}px`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width, height: 950 });
    await page.goto("/");
    const destinationSection = page.locator("section").filter({ has: page.getByRole("heading", { name: "Explore by destination", exact: true }) });
    await expect(destinationSection.locator(".hd-collection-card")).toHaveCount(6);
    expect(await destinationSection.getByRole("heading", { level: 2 }).allTextContents()).not.toEqual(expect.arrayContaining(["California", "Europe", "Caribbean"]));
    await page.goto("/destinations");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Let place lead.");
    await expect(headings(page)).toHaveCount(21);
    for (const name of ["Europe", "Caribbean", "California", "Florence", "San Juan"]) await expect(collection(page).getByRole("heading", { name, exact: true })).toHaveCount(0);
    await noOverflow(page);

    await rail(page).getByRole("button", { name: "Europe", exact: true }).click();
    await expect(headings(page)).toHaveText(["Lyon", "Évora", "London", "Paris", "Lisbon", "Barcelona", "Italy", "Austria"]);
    await expect(tile(page, "Italy")).toContainText("Country fallback · Europe");
    await page.getByLabel("Browse within", { exact: true }).selectOption("italy");
    await expect(headings(page)).toHaveText(["Florence"]);
    await expect(tile(page, "Florence")).toContainText("Italy · Europe");
    await page.getByRole("button", { name: "Search all Italy", exact: true }).click();
    await expect(page).toHaveURL(/destination=italy/);
    await expect(page.locator(".hd-result")).toHaveCount(1);
    await expect(page.locator(".hd-result")).toContainText("Casa Lume");
    await page.getByRole("button", { name: "Browse places within Italy", exact: true }).click();
    await expect(page.getByLabel("Browse within", { exact: true })).toHaveValue("italy");
    await expect(headings(page)).toHaveText(["Florence"]);
    await page.getByRole("button", { name: "Back to Europe ×", exact: true }).click();
    await expect(tile(page, "Italy")).toBeVisible();

    await rail(page).getByRole("button", { name: "Caribbean", exact: true }).click();
    await expect(headings(page)).toHaveText(["Saint Lucia", "Barbados", "Jamaica", "Puerto Rico"]);
    await expect(tile(page, "Puerto Rico")).toContainText("Territory fallback · United States territory · Caribbean");
    await page.getByLabel("Browse within", { exact: true }).selectOption("puerto-rico");
    await expect(headings(page)).toHaveText(["San Juan"]);
    await tile(page, "San Juan").click();
    await expect(page.locator(".hd-result")).toHaveCount(1);
    await expect(page.locator(".hd-result")).toContainText("Isla Linen");
    await expect(page.locator(".hd-result-destination-context")).toContainText("Puerto Rico · Caribbean");
    await noOverflow(page);

    await page.goto("/destinations?within=california");
    await expect(page.getByLabel("Browse within", { exact: true })).toHaveValue("california");
    await expect(rail(page).getByRole("button", { name: "United States", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(headings(page)).toHaveText(["Napa Valley", "San Francisco", "Big Sur"]);
    await noOverflow(page);
    await page.getByRole("button", { name: "Search all California", exact: true }).click();
    await expect(page.locator(".hd-result")).toHaveCount(5);
    await expect(page.getByLabel("Filter by destination")).toHaveValue("california");
    await page.getByLabel("Filter by destination").selectOption("san-francisco");
    await expect(page.locator(".hd-result")).toHaveCount(1);
    await expect(page.locator(".hd-result")).toContainText("Pacific Form");
    await expect(page.locator(".hd-result-destination-context")).toContainText("California · United States");
    await noOverflow(page);

    await page.goto("/destinations");
    await rail(page).getByRole("button", { name: "Europe", exact: true }).click();
    await page.getByLabel("Browse within", { exact: true }).selectOption("austria");
    await rail(page).getByRole("button", { name: "United States", exact: true }).click();
    await expect(page.getByLabel("Browse within", { exact: true })).toHaveValue("");
    await expect(headings(page)).toHaveCount(9);
    await expect(collection(page)).not.toContainText("Innsbruck");
    await page.reload();
    await expect(rail(page).getByRole("button", { name: "United States", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByLabel("Browse within", { exact: true })).toHaveValue("");
    await page.goBack();
    await expect(page.getByLabel("Browse within", { exact: true })).toHaveValue("austria");
    await expect(headings(page)).toHaveText(["Innsbruck"]);
    await page.goForward();
    await expect(headings(page)).toHaveCount(9);
    await page.screenshot({ path: `generated-artifacts/geography-${width}.jpg`, fullPage: true });
    expect(errors).toEqual([]);
  });
}

test("legacy broad URLs preserve scoped detail navigation, saved groups and editable content projects", async ({ page }) => {
  const scopes = [
    { id: "california", name: "California", hotels: ["vale-estate", "pacific-form"], count: 5 },
    { id: "caribbean", name: "Caribbean", hotels: ["seafern-house", "isla-linen"], count: 4 },
    { id: "europe", name: "Europe", hotels: ["casa-lume", "maison-argile"], count: 8 },
  ];
  await page.goto("/");
  await page.evaluate((scopes) => {
    sessionStorage.setItem("curacity-preview-publisher", "afar");
    localStorage.setItem("curacity-discovery-saved-hotels", JSON.stringify(scopes.flatMap((scope) => scope.hotels)));
    localStorage.setItem("curacity-content-projects-v1", JSON.stringify({
      version: 2, drafts: [],
      projects: scopes.map((scope) => ({
        id: `legacy-${scope.id}`, publisherId: "afar", title: "", purpose: { type: "destination", other: "" },
        hotelIds: scope.hotels, destinationId: scope.id, expectedDate: "2027-01-01",
        claimedPurpose: { type: "destination", other: "" }, claimedHotelIds: scope.hotels, status: "in-progress",
        history: [{ status: "claimed", at: "2020-01-01T00:00:00Z" }, { status: "in-progress", at: "2020-01-02T00:00:00Z" }],
      })),
    }));
  }, scopes);
  for (const scope of scopes) {
    await page.goto(`/discover?destination=${scope.id}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(scope.name);
    await expect(page.locator(".hd-result")).toHaveCount(scope.count);
    await page.locator(".hd-result").first().getByRole("button", { name: "View hotel ↗", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/hotels/.*destination=${scope.id}`));
    await page.getByRole("button", { name: "← Back to hotels", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`destination=${scope.id}`));
    await page.goto(`/saved?view=destination&group=${scope.id}`);
    await expect(page.getByRole("region", { name: `${scope.name} group`, exact: true })).toBeVisible();
    await page.goto(`/content/legacy-${scope.id}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(scope.name);
    await expect(page.getByTestId("included-hotel")).toHaveCount(2);
    await page.getByRole("button", { name: "Back to Gathering hotels", exact: true }).click();
    await expect(page.getByRole("combobox", { name: "Destination for this guide (required)", exact: true })).toHaveValue(scope.id);
    await page.getByLabel("Expected publication date", { exact: true }).fill("2027-01-02");
    await page.getByRole("button", { name: "Save changes", exact: true }).click();
    await page.reload();
    await expect(page.getByRole("combobox", { name: "Destination for this guide (required)", exact: true })).toHaveValue(scope.id);
    const stored = await page.evaluate((id) => JSON.parse(localStorage.getItem("curacity-content-projects-v1")!).projects.find((project: { id: string }) => project.id === `legacy-${id}`), scope.id);
    expect(stored.destinationId).toBe(scope.id);
    expect(stored.hotelIds).toEqual(scope.hotels);
  }
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("curacity-discovery-saved-hotels")!))).toEqual(scopes.flatMap((scope) => scope.hotels));
});

test("legacy region browsing context and topic discovery remain available", async ({ page }) => {
  for (const region of ["europe", "caribbean"]) {
    await page.goto(`/discover?destination=${region}`);
    await page.getByRole("button", { name: `Browse places within ${region === "europe" ? "Europe" : "Caribbean"}`, exact: true }).click();
    await expect(page.getByLabel("Browse within", { exact: true })).toHaveValue(region);
    await expect(headings(page)).not.toHaveCount(0);
    await noOverflow(page);
  }
  await page.goto("/destinations?within=not-a-place");
  await expect(headings(page)).toHaveCount(21);
  await page.goto("/topics");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Find your point of view.");
  await expect(headings(page)).toHaveCount(18);
  await expect(page.getByRole("complementary", { name: "Explore by category" })).toBeVisible();
  await expect(page.getByLabel("Browse within", { exact: true })).toHaveCount(0);
});
