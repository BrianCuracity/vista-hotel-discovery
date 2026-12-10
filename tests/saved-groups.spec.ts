import { expect, test, type Page } from "@playwright/test";

const savedKey = "curacity-discovery-saved-hotels";
const contentKey = "curacity-content-projects-v1";
async function seed(page: Page, saved: string[], path = "/saved") {
  await page.goto("/");
  await page.evaluate(({ saved, savedKey, contentKey }) => {
    localStorage.clear(); sessionStorage.clear();
    sessionStorage.setItem("curacity-preview-publisher", "cnt");
    localStorage.setItem(savedKey, JSON.stringify(saved));
    localStorage.removeItem(contentKey);
  }, { saved, savedKey, contentKey });
  await page.goto(path);
}
const group = (page: Page, name: string) => page.getByRole("region", { name: `${name} group`, exact: true });

test("adaptive view prioritizes destinations, then topics, then all without assuming save intent", async ({ page }) => {
  for (const [ids, label] of [
    [["vale-estate", "juniper-farm"], "By destination"],
    [["mercer-house", "tideglass"], "By topic"],
    [["atelier-no-8", "alpine-still"], "All hotels"],
    [["atelier-no-8"], "All hotels"],
    [[], "All hotels"],
  ] as const) {
    await seed(page, [...ids]);
    await expect(page.getByRole("button", { name: label, exact: true })).toHaveAttribute("aria-pressed", "true");
  }
});

test("overlapping destination groups synchronize selection and never count the same hotel twice", async ({ page }) => {
  await seed(page, ["vale-estate", "juniper-farm", "pacific-form", "mercer-house"]);
  await expect(page.locator(".hd-saved-group")).toHaveCount(3);
  await expect(page.locator(".hd-saved-group").first()).toContainText("California");
  await expect(page.locator(".hd-saved-meta")).toHaveText("4 saved hotels");
  await group(page, "Napa Valley").getByRole("button", { name: /^Start a piece with this group/ }).click();
  await expect(page.locator(".hd-selected-count")).toHaveText("2 selected");
  await expect(group(page, "California").getByLabel("Select The Vale Estate", { exact: true })).toBeChecked();
  await group(page, "California").getByLabel("Select The Vale Estate", { exact: true }).uncheck();
  await expect(group(page, "Napa Valley").getByLabel("Select The Vale Estate", { exact: true })).not.toBeChecked();
  await group(page, "California").getByRole("button", { name: /^Start a piece with this group/ }).click();
  await expect(page.locator(".hd-selected-count")).toHaveText("3 selected");
  await page.getByLabel("Select The Mercer House", { exact: true }).check();
  await page.getByRole("button", { name: "Continue with selected hotels" }).click();
  const selected = new URL(page.url()).searchParams.getAll("hotel");
  expect(selected.length).toBe(4); expect(new Set(selected).size).toBe(4);
  expect(await page.evaluate((key) => localStorage.getItem(key), contentKey)).toBeNull();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByRole("button", { name: "By destination" })).toHaveAttribute("aria-pressed", "true");
  expect(new URL(page.url()).searchParams.get("group")).toBe("california");
  await expect(page.getByRole("button", { name: "Start a piece", exact: true })).toBeVisible();
});

test("topic grouping changes PDP research thread and preserves selection, reload, back and cancellation", async ({ page }) => {
  await seed(page, ["mercer-house", "tideglass"]);
  await group(page, "Wellness & Spa").getByRole("button", { name: /^Start a piece with this group/ }).click();
  await group(page, "Wellness & Spa").getByRole("button", { name: "View The Mercer House", exact: true }).click();
  expect(new URL(page.url()).searchParams.get("topic")).toBe("wellness");
  await expect(page.locator(".hd-lead-topic")).toContainText("Chosen topic");
  await expect(page.locator(".hd-fact").first()).toHaveAttribute("id", "hotel-topic-wellness");
  await page.reload();
  await page.getByRole("button", { name: "Back to Saved Hotels" }).click();
  await expect(page.locator(".hd-selected-count")).toHaveText("2 selected");
  await page.reload();
  await expect(page.locator(".hd-selected-count")).toHaveText("2 selected");
  await group(page, "Wellness & Spa").getByRole("button", { name: "View The Mercer House", exact: true }).click();
  await page.goBack();
  await expect(page.getByRole("button", { name: "By topic", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Continue with selected hotels" }).click();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  expect(new URL(page.url()).searchParams.get("group")).toBe("wellness");
  expect(await page.evaluate((key) => localStorage.getItem(key), contentKey)).toBeNull();
});

test("destination PDP entry keeps recommendations geographic; all and fallback entries invent no chosen topic", async ({ page }) => {
  await seed(page, ["vale-estate", "juniper-farm", "mercer-house"]);
  await group(page, "Napa Valley").getByRole("button", { name: "View The Vale Estate", exact: true }).click();
  expect(new URL(page.url()).searchParams.get("destination")).toBe("napa-valley");
  expect(new URL(page.url()).searchParams.has("topic")).toBe(false);
  await expect(page.getByRole("heading", { name: "Other hotels in Napa Valley" })).toBeVisible();
  await page.getByRole("button", { name: "Back to Saved Hotels" }).click();
  await page.getByRole("region", { name: "Other saved hotels", exact: true }).getByRole("button", { name: "View The Mercer House", exact: true }).click();
  expect(new URL(page.url()).searchParams.has("topic")).toBe(false);
  await expect(page.locator(".hd-lead-topic")).not.toContainText("Chosen topic");
  await page.getByRole("button", { name: "Back to Saved Hotels" }).click();
  await page.getByRole("button", { name: "All hotels", exact: true }).click();
  await page.getByRole("button", { name: "View The Vale Estate", exact: true }).click();
  expect(new URL(page.url()).searchParams.has("topic")).toBe(false);
  expect(new URL(page.url()).searchParams.has("destination")).toBe(false);
});

test("user-chosen view survives unsaves and shrinking groups with singles visible and usable", async ({ page }) => {
  await seed(page, ["vale-estate", "juniper-farm"]);
  await page.getByRole("button", { name: "By topic", exact: true }).click();
  await group(page, "Fine Dining").getByRole("button", { name: /^Start a piece with this group/ }).click();
  await group(page, "Fine Dining").getByRole("button", { name: "Remove Juniper Farm Lodge from saved hotels", exact: true }).click();
  await expect(page.locator(".hd-selected-count")).toHaveText("1 selected");
  await expect(page.getByRole("button", { name: "By topic", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".hd-saved-group-note").last()).toContainText("No shared topic yet");
  await expect(page.getByRole("button", { name: "View The Vale Estate", exact: true })).toHaveCount(1);
  await page.getByRole("button", { name: "Remove The Vale Estate from saved hotels", exact: true }).click();
  await expect(page.getByRole("heading", { name: "A collection begins with a detail." })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "By topic", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("coverage updates preserve groups and synchronized selections even with legacy hide URLs", async ({ page, context }) => {
  await seed(page, ["mercer-house", "tideglass"], "/saved?view=topic&hideCovered=1");
  await group(page, "Fine Dining").getByRole("button", { name: /^Start a piece with this group/ }).click();
  const other = await context.newPage();
  await other.goto("/");
  await other.evaluate((key) => {
    const project = (hotel: string) => ({
      id: hotel, publisherId: "cnt", title: hotel, purpose: { type: "review", other: "" },
      hotelIds: [hotel], claimedHotelIds: [hotel], claimedPurpose: { type: "review", other: "" },
      expectedDate: "2020-01-01", status: "claimed",
      history: [{ status: "claimed", at: "2020-01-01T00:00:00Z" }],
    });
    localStorage.setItem(key, JSON.stringify({ version: 2, drafts: [], projects: [project("mercer-house"), project("tideglass")] }));
  }, contentKey);
  await expect(page.locator(".hd-active-badge")).toHaveCount(6);
  await expect(page.locator(".hd-saved-meta")).toHaveText("2 saved hotels");
  await expect(page.locator(".hd-selected-count")).toHaveText("2 selected");
  await expect(page.getByRole("button", { name: "Continue with selected hotels" })).toBeEnabled();
  await expect(page.getByRole("button", { name: "By topic", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Select The Mercer House", { exact: true })).toHaveCount(3);
  for (const checkbox of await page.getByLabel("Select The Mercer House", { exact: true }).all()) await expect(checkbox).toBeChecked();
  await expect(group(page, "Fine Dining")).toBeVisible();
  await page.getByRole("button", { name: "Continue with selected hotels" }).click();
  await expect(page.locator(".hd-piece-reminder .hd-active-badge")).toHaveCount(2);
  // Removing coverage in another tab updates reminders, not pending hotels.
  await other.evaluate((key) => localStorage.setItem(key, JSON.stringify({ version: 2, drafts: [], projects: [] })), contentKey);
  await expect(page.locator(".hd-piece-reminder .hd-active-badge")).toHaveCount(0);
  await expect(page.locator(".hd-piece-reminder")).toHaveCount(2);
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await other.evaluate((key) => localStorage.setItem(key, "{bad"), contentKey);
  await expect(page.getByRole("alert")).toContainText("Stored content-project data is invalid");
  await expect(page.locator(".hd-active-badge")).toHaveCount(0);
  await expect(page.getByLabel("Hide hotels in active or published content", { exact: true })).toHaveCount(0);
  await expect(group(page, "Fine Dining")).toBeVisible();
  await expect(page.locator(".hd-saved-meta")).toHaveText("2 saved hotels");
  await other.close();
});

test("unsaving after Continue cannot enter the new draft; older drafts stay independent", async ({ page, context }) => {
  await seed(page, ["mercer-house", "tideglass"], "/saved?view=all");
  await page.getByRole("button", { name: "Start a piece", exact: true }).click();
  await page.getByLabel("Select The Mercer House", { exact: true }).check();
  await page.getByLabel("Select Tideglass Miami", { exact: true }).check();
  await page.getByRole("button", { name: "Continue with selected hotels" }).click();
  const other = await context.newPage(); await other.goto("/");
  await other.evaluate((key) => localStorage.setItem(key, JSON.stringify(["mercer-house"])), savedKey);
  await expect(page.getByText(/^Unsaved hotels were removed/)).toBeVisible();
  await page.getByRole("radio", { name: /^Hotel Review/ }).check();
  await page.getByRole("button", { name: "Create piece idea" }).click();
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).drafts[0].hotelIds, contentKey)).toEqual(["mercer-house"]);
  await page.goto("/saved?view=all");
  await page.getByRole("button", { name: "Start a piece", exact: true }).click();
  await page.getByLabel("Select The Mercer House", { exact: true }).check();
  await page.getByRole("button", { name: "Continue with selected hotels" }).click();
  await page.getByRole("radio", { name: /^Feature/ }).check();
  await page.getByRole("button", { name: "Create piece idea" }).click();
  const drafts = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).drafts, contentKey);
  expect(drafts).toHaveLength(2); expect(drafts[0].purpose.type).toBe("review");
  await other.close();
});

test("group controls and selection work with keyboard at phone tablet and desktop widths", async ({ page }) => {
  for (const width of [390, 820, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await seed(page, ["vale-estate", "juniper-farm", "mercer-house"]);
    const topic = page.getByRole("button", { name: "By topic", exact: true });
    await topic.focus(); await page.keyboard.press("Enter");
    await expect(topic).toHaveAttribute("aria-pressed", "true");
    const action = group(page, "Fine Dining").getByRole("button", { name: /^Start a piece with this group/ });
    await action.focus(); await page.keyboard.press("Enter");
    await expect(page.locator(".hd-selected-count")).toHaveText("3 selected");
    const checkbox = group(page, "Fine Dining").getByLabel("Select The Mercer House", { exact: true });
    await checkbox.focus(); await page.keyboard.press("Space");
    await expect(page.locator(".hd-selected-count")).toHaveText("2 selected");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `generated-artifacts/saved-groups-${width}.png` });
    await page.getByRole("button", { name: "Cancel selection" }).click();
    expect(await page.evaluate((key) => localStorage.getItem(key), contentKey)).toBeNull();
  }
});

test("invalid saved return paths cannot redirect content cancellation or PDP back outside known routes", async ({ page }) => {
  for (const value of ["https://example.com", "//example.com", "/saved?redirect=https://example.com", "/saved?view=all&group=wellness"]) {
    await page.goto(`/content/new?${new URLSearchParams({ returnTo: value })}`);
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(page).toHaveURL(/\/content\?view=workspace$/);
    await page.goto(`/hotels/mercer-house?${new URLSearchParams({ savedReturn: value })}`);
    await page.getByRole("button", { name: "Back to hotels" }).click();
    await expect(page).toHaveURL(/\/discover\?/);
  }
});
