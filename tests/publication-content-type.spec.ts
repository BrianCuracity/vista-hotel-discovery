import { expect, test, type Page } from "@playwright/test";

const key = "curacity-content-projects-v1";
const read = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), key);
async function seed(page: Page, type = "review", legacy = false) {
  await page.goto("/");
  await page.evaluate(({ key, type, legacy }) => {
    sessionStorage.setItem("curacity-preview-publisher", "afar");
    const purpose = { type, other: type === "other" ? "Personal travel essay" : "" };
    const hotelIds = ["comparison", "list"].includes(type) ? ["mercer-house", "tideglass"] : ["mercer-house"];
    const project = {
      id: "publication-test", publisherId: "afar", title: "Publication test", purpose, hotelIds,
      expectedDate: "2020-01-01", claimedPurpose: purpose, claimedHotelIds: hotelIds,
      status: legacy ? "claimed" : "in-progress",
      history: [{ status: "claimed", at: "2020-01-01T00:00:00Z" }, ...(!legacy ? [{ status: "in-progress", at: "2020-01-02T00:00:00Z" }] : [])],
    };
    localStorage.setItem(key, JSON.stringify(legacy ? { version: 1, draft: null, projects: [project] } : { version: 2, drafts: [], projects: [project] }));
  }, { key, type, legacy });
  await page.goto("/content/publication-test");
}
async function details(page: Page) {
  await page.getByLabel("Published-content URL").fill("https://example.com/live");
  await page.getByLabel("Actual publication date").fill("2020-01-03");
}

test("every inherited content type publishes without type interaction and survives reload", async ({ page }) => {
  for (const type of ["review", "comparison", "list", "destination", "news", "feature", "practical", "other"]) {
    await seed(page, type);
    const before = (await read(page)).projects[0];
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expect(page.getByLabel(/I confirm the published purpose/)).toHaveCount(0);
    await details(page);
    await page.getByRole("button", { name: "Mark as published" }).evaluate((button: HTMLButtonElement) => { button.click(); button.click(); });
    await expect(page.locator(".hd-published-panel")).toBeVisible();
    const after = (await read(page)).projects[0];
    expect(after.publication.purpose).toEqual(before.purpose);
    expect(after.publication.hotelIds).toEqual(before.hotelIds);
    expect(after.claimedPurpose).toEqual(before.claimedPurpose);
    expect(after.history).toHaveLength(3);
    await page.reload();
    expect((await read(page)).projects[0]).toEqual(after);
  }
});

test("optional type editing is keyboard accessible, restores previous valid choices, and cancels without saving", async ({ page }) => {
  for (const width of [320, 390, 820, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await seed(page, "other");
    const before = await read(page);
    const change = page.getByRole("button", { name: "Change content type", exact: true });
    await change.focus();
    await page.keyboard.press("Enter");
    await expect(change).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("radio")).toHaveCount(8);
    await expect(page.getByLabel("Describe the main purpose", { exact: true })).toHaveValue("Personal travel essay");
    await page.getByRole("radio", { name: /^Other/ }).focus();
    await page.keyboard.press("ArrowUp");
    await expect(page.getByRole("radio", { name: /^Practical/ })).toBeChecked();
    await page.getByRole("button", { name: "Cancel content type change" }).click();
    await expect(change).toBeFocused();
    await expect(page.locator(".hd-publication-type-summary")).toContainText("Personal travel essay");
    await change.click();
    await page.getByRole("radio", { name: /^Feature/ }).check();
    await page.getByRole("button", { name: "Done changing content type" }).click();
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expect(page.locator(".hd-publication-type-summary")).toContainText("Feature/Profile");
    await change.click();
    await page.getByRole("radio", { name: /^Other/ }).check();
    await page.getByLabel("Describe the main purpose", { exact: true }).fill("1234567");
    await details(page);
    await page.getByRole("button", { name: "Mark as published" }).click();
    await expect(page.locator(".hd-finish-panel [role=alert]")).toContainText("meaningful word");
    await page.getByRole("button", { name: "Cancel content type change" }).click();
    await expect(page.locator(".hd-publication-type-summary")).toContainText("Feature/Profile");
    await expect(page.getByLabel("Published-content URL")).toHaveValue("https://example.com/live");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (width === 390) await page.locator(".hd-finish-panel").screenshot({ path: "generated-artifacts/publication-phone.png" });
    await page.getByRole("button", { name: "Cancel publication" }).click();
    expect(await read(page)).toEqual(before);
    await page.getByRole("button", { name: "Record publication" }).click();
    await expect(page.locator(".hd-publication-type-summary")).toContainText("Personal travel essay");
    await expect(page.getByLabel("Published-content URL")).toHaveValue("");
    await expect(page.getByLabel("Actual publication date")).toHaveValue("");
  }
});

test("changed Other write-in and actual hotels publish separately from the original plan", async ({ page }) => {
  await seed(page);
  const before = (await read(page)).projects[0];
  await page.getByRole("button", { name: "Change content type", exact: true }).click();
  await page.getByRole("radio", { name: /^Comparison/ }).check();
  await details(page);
  await page.getByRole("button", { name: "Mark as published" }).click();
  await expect(page.locator(".hd-finish-panel [role=alert]")).toContainText("at least two hotels");
  await page.getByRole("radio", { name: /^Other/ }).check();
  await page.getByLabel("Describe the main purpose", { exact: true }).fill("  A design travel essay  ");
  await page.getByRole("button", { name: "Remove The Mercer House from project", exact: true }).click();
  await page.getByRole("button", { name: "Mark as published" }).click();
  await expect(page.locator(".hd-finish-panel [role=alert]")).toContainText("Select at least one hotel");
  await page.locator(".hd-picker-result").filter({ hasText: "Tideglass Miami" }).getByRole("button", { name: "Add to project", exact: true }).click();
  await page.getByRole("button", { name: "Done changing content type" }).click();
  await page.getByRole("button", { name: "Mark as published" }).click();
  await expect(page.locator(".hd-published-panel")).toBeVisible();
  const after = (await read(page)).projects[0];
  expect(after.publication.purpose).toEqual({ type: "other", other: "A design travel essay" });
  expect(after.publication.hotelIds).toEqual(["tideglass"]);
  expect(after.purpose).toEqual(before.purpose);
  expect(after.hotelIds).toEqual(before.hotelIds);
  expect(after.claimedPurpose).toEqual(before.claimedPurpose);
  await page.reload();
  expect((await read(page)).projects[0]).toEqual(after);
});

test("reopening a cancelled publication reads the persisted piece before storage events arrive", async ({ page, context }) => {
  await page.addInitScript(() => {
    for (const name of ["storage", "focus", "pageshow"]) window.addEventListener(name, (event) => event.stopImmediatePropagation());
  });
  await seed(page);
  await details(page);
  await page.getByRole("button", { name: "Cancel publication" }).click();
  const other = await context.newPage();
  await other.goto("/content/publication-test");
  await other.getByRole("button", { name: "Edit unfinished plan" }).click();
  await other.getByRole("radio", { name: /^Other/ }).check();
  await other.getByLabel("Describe the main purpose", { exact: true }).fill("The current persisted essay");
  await other.getByRole("button", { name: "Save plan changes" }).click();
  await expect(page.locator(".hd-project-overview h2")).toHaveText("Hotel Review");
  await page.getByRole("button", { name: "Record publication" }).click();
  await expect(page.locator(".hd-publication-type-summary")).toContainText("The current persisted essay");
  await expect(page.getByRole("radio")).toHaveCount(0);
  await expect(page.getByLabel("Published-content URL")).toHaveValue("");
  await details(page);
  await page.getByRole("button", { name: "Mark as published" }).click();
  await expect(page.locator(".hd-published-panel")).toBeVisible();
  expect((await read(page)).projects[0].publication.purpose.other).toBe("The current persisted essay");
  await other.close();
});

for (const suppressEvents of [false, true]) {
  test(`stale type/hotel selections are protected with storage events ${suppressEvents ? "delayed" : "delivered"}`, async ({ page, context }) => {
    if (suppressEvents) await page.addInitScript(() => {
      for (const name of ["storage", "focus", "pageshow"]) window.addEventListener(name, (event) => event.stopImmediatePropagation());
    });
    await seed(page);
    await details(page);
    await page.getByRole("button", { name: "Change content type", exact: true }).click();
    await page.getByRole("radio", { name: /^Other/ }).check();
    await page.getByLabel("Describe the main purpose", { exact: true }).fill("Unsaved publication essay");
    const other = await context.newPage();
    await other.goto("/content/publication-test");
    await other.getByRole("button", { name: "Edit unfinished plan" }).click();
    await other.getByRole("radio", { name: /^Feature/ }).check();
    await other.getByRole("button", { name: "Remove The Mercer House from project", exact: true }).click();
    await other.locator(".hd-picker-result").filter({ hasText: "Tideglass Miami" }).getByRole("button", { name: "Add to project", exact: true }).click();
    await other.getByRole("button", { name: "Save plan changes" }).click();
    if (!suppressEvents) await expect(page.locator(".hd-project-overview h2")).toHaveText("Feature/Profile");
    await page.getByRole("button", { name: "Mark as published" }).click();
    await expect(page.locator(".hd-finish-panel [role=alert]")).toContainText("Cancel publication");
    await expect(page.getByLabel("Describe the main purpose", { exact: true })).toHaveValue("Unsaved publication essay");
    await expect(page.getByLabel("Published-content URL")).toHaveValue("https://example.com/live");
    await expect(page.locator(".hd-finish-panel .hd-selection-summary")).toContainText("The Mercer House");
    expect((await read(page)).projects[0].status).toBe("in-progress");
    await page.getByRole("button", { name: "Cancel publication" }).click();
    await page.getByRole("button", { name: "Record publication" }).click();
    await expect(page.locator(".hd-publication-type-summary")).toContainText("Feature/Profile");
    await expect(page.locator(".hd-finish-panel .hd-selection-summary")).toContainText("Tideglass Miami");
    await details(page);
    await page.getByRole("button", { name: "Mark as published" }).click();
    await expect(page.locator(".hd-published-panel")).toBeVisible();
    await other.close();
  });
}
