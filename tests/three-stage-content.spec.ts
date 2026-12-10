import { expect, test, type Page } from "@playwright/test";

const key = "curacity-content-projects-v1";
const read = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), key);
async function stages(page: Page, current: string, completed: number) {
  const indicator = page.getByRole("list", { name: "Content stages" });
  await expect(indicator.getByRole("listitem")).toHaveCount(3);
  await expect(indicator.locator("[aria-current=step]")).toContainText(current);
  await expect(indicator.getByText("Completed", { exact: true })).toHaveCount(completed);
  await expect(indicator.getByText("Future", { exact: true })).toHaveCount(2 - completed);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}
async function gathering(page: Page) {
  await page.goto("/content/new?hotel=mercer-house");
  await page.getByRole("radio", { name: /^Hotel Review/ }).check();
  await page.getByRole("button", { name: "Create piece idea" }).click();
}
async function confirmation(page: Page) {
  await expect(page.locator(".hd-publication-type-summary")).toContainText("Hotel Review");
  await expect(page.getByRole("radio")).toHaveCount(0);
  await page.getByLabel("Published-content URL").fill("https://example.com/live");
  await page.getByLabel("Actual publication date").fill("2020-01-01");
}

test("all three stages, inline date validation, cancellation and keyboard transitions at every size", async ({ page }) => {
  for (const width of [320, 390, 820, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/content/new");
    await stages(page, "Gathering hotels", 0);
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await gathering(page);
    await stages(page, "Gathering hotels", 0);
    const before = await read(page);
    await page.getByRole("button", { name: "Start drafting", exact: true }).click();
    await expect(page.locator(".hd-content-submit")).toContainText("valid planned publication date");
    expect(await read(page)).toEqual(before);
    await page.getByLabel(/^Expected publication date/).fill("2020-01-01");
    await page.getByRole("button", { name: "Start drafting", exact: true }).focus();
    await page.keyboard.press("Enter");
    await stages(page, "In progress", 1);
    await expect(page.getByRole("button", { name: /Claim|Start work/ })).toHaveCount(0);
    const started = await read(page);
    expect(started.projects.at(-1).status).toBe("in-progress");
    await confirmation(page);
    await page.getByRole("button", { name: "Cancel publication" }).click();
    expect(await read(page)).toEqual(started);
    await stages(page, "In progress", 1);
    await page.getByRole("button", { name: "Record publication" }).click();
    await expect(page.getByLabel("Published-content URL")).toHaveValue("");
    await confirmation(page);
    await page.getByRole("button", { name: "Mark as published" }).evaluate((button: HTMLButtonElement) => { button.click(); button.click(); });
    await stages(page, "Published", 2);
    expect((await read(page)).projects.at(-1).history).toHaveLength(3);
    await page.reload();
    await stages(page, "Published", 2);
    await expect(page.getByRole("link", { name: "Open final published content" })).toHaveAttribute("href", "https://example.com/live");
  }
});

test("legacy commitment stays gathering with its exact history until one Start drafting action", async ({ page }) => {
  await page.goto("/");
  await page.evaluate((key) => {
    const purpose = { type: "review", other: "" };
    const legacy = { id: "legacy", publisherId: "afar", title: "Legacy idea", purpose, hotelIds: ["mercer-house"], expectedDate: "2020-01-01", claimedPurpose: purpose, claimedHotelIds: ["mercer-house"], status: "claimed", history: [{ status: "claimed", at: "2020-01-01T00:00:00Z" }] };
    localStorage.setItem(key, JSON.stringify({ version: 1, draft: null, projects: [legacy] }));
  }, key);
  await page.goto("/content/legacy");
  await stages(page, "Gathering hotels", 0);
  const original = await read(page);
  expect(original.projects[0].history).toHaveLength(1);
  await page.getByRole("button", { name: "Edit unfinished plan" }).click();
  await expect(page.getByRole("button", { name: "Start drafting" })).toHaveCount(0);
  await page.getByLabel("Project title").fill("Cancelled change");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  expect(await read(page)).toEqual(original);
  await page.getByRole("button", { name: "Start drafting" }).evaluate((button: HTMLButtonElement) => { button.click(); button.click(); });
  await stages(page, "In progress", 1);
  const updated = await read(page);
  expect(updated.projects[0].publisherId).toBe("afar");
  expect(updated.projects[0].history[0]).toEqual(original.projects[0].history[0]);
  expect(updated.projects[0].history).toHaveLength(2);
  await page.getByRole("button", { name: "Record publication" }).click();
  await confirmation(page);
  await page.getByRole("button", { name: "Mark as published" }).click();
  await stages(page, "Published", 2);
});

test("an open publication confirmation cannot overwrite a cross-tab plan change", async ({ page, context }) => {
  await gathering(page);
  await page.getByLabel(/^Expected publication date/).fill("2027-01-01");
  await page.getByRole("button", { name: "Start drafting" }).click();
  const path = new URL(page.url()).pathname;
  await confirmation(page);
  const other = await context.newPage();
  await other.goto(path);
  await other.getByRole("button", { name: "Edit unfinished plan" }).click();
  await other.getByLabel("Project title").fill("Updated elsewhere");
  await other.getByRole("button", { name: "Save plan changes" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Updated elsewhere");
  await page.getByRole("button", { name: "Mark as published" }).click();
  await expect(page.locator(".hd-finish-panel [role=alert]")).toContainText("changed since you began");
  expect((await read(page)).projects[0].status).toBe("in-progress");
  await page.getByRole("button", { name: "Cancel publication" }).click();
  await page.getByRole("button", { name: "Record publication" }).click();
  await confirmation(page);
  await page.getByRole("button", { name: "Mark as published" }).click();
  await stages(page, "Published", 2);
});
