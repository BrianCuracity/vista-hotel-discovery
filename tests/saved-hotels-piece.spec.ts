import { expect, test, type Page } from "@playwright/test";

const savedKey = "curacity-discovery-saved-hotels";
const contentKey = "curacity-content-projects-v1";
const saved = ["mercer-house", "tideglass", "alpine-still", "vale-estate"];
async function openSaved(page: Page) {
  await page.goto("/");
  await page.evaluate(({ savedKey, contentKey, saved }) => {
    localStorage.setItem(savedKey, JSON.stringify(saved));
    localStorage.removeItem(contentKey);
  }, { savedKey, contentKey, saved });
  await page.goto("/saved?view=all");
}

test("saved hotels deliberately seed only chosen hotels and cancel creates nothing", async ({ page }) => {
  await openSaved(page);
  await expect(page.getByRole("button", { name: "Start a piece", exact: true })).toHaveCount(1);
  await page.getByRole("button", { name: "Start a piece", exact: true }).click();
  await expect(page.getByRole("button", { name: "Continue with selected hotels" })).toBeDisabled();
  await page.getByLabel("Select The Mercer House", { exact: true }).check();
  await page.getByLabel("Select Alpine Still", { exact: true }).check();
  await page.getByRole("button", { name: "Continue with selected hotels" }).click();
  expect(new URL(page.url()).searchParams.getAll("hotel")).toEqual(["mercer-house", "alpine-still"]);
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page).toHaveURL(/\/saved\?view=all$/);
  expect(await page.evaluate((key) => localStorage.getItem(key), contentKey)).toBeNull();
  await page.getByRole("button", { name: "Start a piece", exact: true }).click();
  await page.getByLabel("Select The Mercer House", { exact: true }).check();
  await page.getByLabel("Select Alpine Still", { exact: true }).check();
  await page.getByRole("button", { name: "Continue with selected hotels" }).click();
  await page.getByRole("radio", { name: /^Curated List/ }).check();
  await page.getByRole("button", { name: "Create piece idea" }).click();
  const state = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), contentKey);
  expect(state.drafts[0].hotelIds).toEqual(["mercer-house", "alpine-still"]);
  expect(state.drafts[0].purpose.type).toBe("list");
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), savedKey)).toEqual(saved);
});

test("unsaving a selected hotel removes its selection; cancelled selection is reset", async ({ page }) => {
  await openSaved(page);
  await page.getByRole("button", { name: "Start a piece", exact: true }).click();
  await page.getByLabel("Select The Mercer House", { exact: true }).check();
  await page.locator(".hd-saved-card-wrap").filter({ has: page.getByLabel("Select The Mercer House", { exact: true }) }).getByRole("button", { name: /Remove .*saved/ }).click();
  await expect(page.getByRole("button", { name: "Continue with selected hotels" })).toBeDisabled();
  await page.getByLabel("Select Alpine Still", { exact: true }).check();
  await page.getByRole("button", { name: "Cancel selection" }).click();
  await page.getByRole("button", { name: "Start a piece", exact: true }).click();
  await expect(page.getByLabel("Select Alpine Still", { exact: true })).not.toBeChecked();
  expect(await page.evaluate((key) => localStorage.getItem(key), contentKey)).toBeNull();
});

test("multiple seed validation rejects unknown hotels and deduplicates valid seeds", async ({ page }) => {
  await page.goto("/content/new?hotel=mercer-house&hotel=unknown&returnTo=%2Fsaved");
  await expect(page.getByRole("heading", { name: "Some selected hotels are unavailable." })).toBeVisible();
  await expect(page.getByRole("button", { name: "Create piece idea" })).toHaveCount(0);
  expect(await page.evaluate((key) => localStorage.getItem(key), contentKey)).toBeNull();
  await page.goto("/content/new?hotel=mercer-house&hotel=mercer-house&hotel=tideglass");
  await page.getByRole("radio", { name: /^Comparison/ }).check();
  await page.getByRole("button", { name: "Create piece idea" }).click();
  const state = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), contentKey);
  expect(state.drafts[0].hotelIds).toEqual(["mercer-house", "tideglass"]);
});

test("facts, chosen-topic emphasis and other topics are available on responsive PDP", async ({ page }) => {
  for (const width of [390, 820, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/hotels/mercer-house?topic=wellness");
    await expect(page.getByRole("heading", { name: "At a glance" })).toBeVisible();
    await expect(page.locator(".hd-property-facts-grid")).toContainText("Townhouse hotel");
    await expect(page.locator(".hd-property-facts-grid")).toContainText("32");
    await expect(page.locator(".hd-fact").first()).toHaveAttribute("id", "hotel-topic-wellness");
    await expect(page.locator(".hd-fact").first().locator("strong")).toContainText("bathing suite");
    await expect(page.getByRole("navigation", { name: "Associated hotel topics" })).toContainText("Fine Dining");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.getByRole("button", { name: "Save The Mercer House", exact: true })).toHaveAttribute("aria-pressed", "false");
  }
});
