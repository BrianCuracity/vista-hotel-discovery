import { expect, test, type Page } from "@playwright/test";

const key = "curacity-content-projects-v1";
const savedKey = "curacity-discovery-saved-hotels";
const read = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), key);
async function start(page: Page, hotel = "mercer-house", purpose = "Hotel Review") {
  await page.goto(`/hotels/${hotel}`);
  const save = page.locator(".hd-save-primary");
  if (await save.getAttribute("aria-pressed") !== "true") await save.click();
  const dialog = page.getByRole("dialog");
  await (await dialog.count() ? dialog : page).getByRole("button", { name: "Start a piece", exact: true }).click();
  await page.getByRole("radio", { name: new RegExp(`^${purpose}`) }).check();
  await page.getByRole("button", { name: "Create piece idea" }).click();
}

test("first save is optional, dismissible and noncommittal; later saves stay quiet", async ({ page }) => {
  await page.goto("/hotels/mercer-house?topic=fine-dining&destination=new-york-city");
  const save = page.locator(".hd-save-primary");
  await save.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Keep exploring" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("button", { name: "Start a piece" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(dialog.getByRole("button", { name: "Keep exploring" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(save).toBeFocused();
  await expect(save).toHaveAttribute("aria-pressed", "true");
  expect(await read(page)).toBeNull();
  await page.getByRole("button", { name: "Start a piece", exact: true }).click();
  await expect(page.getByRole("radio")).toHaveCount(8);
  await expect(page.getByText("Choose the option that best describes the main purpose of your piece.")).toBeVisible();
  await expect(page.getByRole("combobox", { name: /publisher/i })).toHaveCount(0);
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  expect(await read(page)).toBeNull();
  await expect(page).toHaveURL(/topic=fine-dining&destination=new-york-city/);
  await page.goto("/hotels/tideglass");
  await page.locator(".hd-save-primary").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("status").first()).toContainText("saved");
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), savedKey)).toEqual(["mercer-house", "tideglass"]);
  await page.locator(".hd-save-primary").click();
  await expect(page.locator(".hd-save-primary")).toHaveAttribute("aria-pressed", "false");
  expect(await read(page)).toBeNull();
});

test("new pieces remain separate, unrelated bookmarks aren't imported, and deletion confirms", async ({ page }) => {
  await page.goto("/");
  await page.evaluate((key) => localStorage.setItem(key, JSON.stringify(["mercer-house", "tideglass", "alpine-still"])), savedKey);
  await start(page);
  const first = (await read(page)).drafts[0];
  expect(first.hotelIds).toEqual(["mercer-house"]);
  expect(first.purpose.type).toBe("review");
  expect(first.expectedDate).toBe("");
  expect(first.publisherId).toBe("");
  await start(page, "tideglass", "Feature/Profile");
  const state = await read(page);
  expect(state.drafts).toHaveLength(2);
  expect(state.drafts[0]).toEqual(first);
  expect(state.drafts[1].hotelIds).toEqual(["tideglass"]);
  expect(state.drafts[1].purpose.type).toBe("feature");
  await page.getByRole("button", { name: "My Activations", exact: true }).click();
  const cards = page.locator(".hd-content-draft-card");
  await expect(cards).toHaveCount(2);
  await expect(cards.nth(0)).toContainText("Hotel Review · The Mercer House");
  await expect(cards.nth(1)).toContainText("Feature/Profile · Tideglass Miami");
  await cards.nth(0).getByRole("button", { name: "Continue gathering" }).click();
  await expect(page.locator(".hd-selection-summary")).toContainText("The Mercer House");
  await expect(page.getByRole("radio", { name: /^Hotel Review/ })).toBeChecked();
  await page.reload();
  expect((await read(page)).drafts).toEqual(state.drafts);
  await page.getByRole("button", { name: "My Activations", exact: true }).click();
  page.once("dialog", (dialog) => dialog.dismiss());
  await cards.first().getByRole("button", { name: "Delete draft" }).click();
  expect((await read(page)).drafts).toEqual(state.drafts);
  page.once("dialog", (dialog) => dialog.accept());
  await cards.first().getByRole("button", { name: "Delete draft" }).click();
  expect((await read(page)).drafts).toEqual([state.drafts[1]]);
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), savedKey)).toEqual(["mercer-house", "tideglass", "alpine-still"]);
});

test("legacy unfinished draft and claimed project survive migration and new creation", async ({ page }) => {
  await start(page);
  await page.getByLabel(/^Expected publication date/).fill("2027-01-01");
  await page.getByRole("button", { name: "Start drafting" }).click();
  await expect(page.locator(".hd-content-stages [aria-current=step]")).toContainText("In progress");
  // Seed an authentic legacy commitment without inventing a drafting event.
  await page.evaluate((key) => {
    const state = JSON.parse(localStorage.getItem(key)!);
    state.projects[0].status = "claimed";
    state.projects[0].history = state.projects[0].history.slice(0, 1);
    localStorage.setItem(key, JSON.stringify(state));
  }, key);
  await start(page, "tideglass", "News");
  const before = await read(page);
  await page.evaluate(({ key, before }) => localStorage.setItem(key, JSON.stringify({ version: 1, projects: before.projects, draft: before.drafts[0] })), { key, before });
  await page.goto("/content");
  await expect(page.locator(".hd-content-draft-card")).toContainText("News · Tideglass Miami");
  await expect(page.locator(".hd-project-row")).toContainText("Hotel Review");
  await start(page, "alpine-still", "Destination Guide");
  const after = await read(page);
  expect(after.version).toBe(2);
  expect(after.projects).toEqual(before.projects);
  expect(after.drafts[0]).toEqual(before.drafts[0]);
  expect(after.drafts[1].hotelIds).toEqual(["alpine-still"]);
});

test("topic, destination, combined and direct recommendations exclude current hotel", async ({ page }) => {
  for (const [params, names] of [
    ["topic=fine-dining&destination=miami", ["Tideglass Miami"]],
    ["destination=miami", ["Tideglass Miami", "Coral Atelier"]],
    ["topic=wellness&destination=miami", ["Tideglass Miami"]],
  ] as const) {
    await page.goto(`/hotels/paloma-miami?${params}`);
    const related = page.locator(".hd-related-section");
    await expect(related.locator(".hd-result")).toHaveCount(names.length);
    for (const name of names) await expect(related).toContainText(name);
    await expect(related.getByRole("button", { name: "Paloma House", exact: true })).toHaveCount(0);
  }
  await page.goto("/hotels/mercer-house?topic=wellness");
  await expect(page.locator(".hd-related-section .hd-result")).toHaveCount(4);
  await page.goto("/hotels/mercer-house?topic=adventure&destination=new-york-city");
  await expect(page.getByText("No relevant recommendations yet.")).toBeVisible();
  await page.goto("/hotels/mercer-house");
  await expect(page.locator(".hd-related-section")).toContainText("Related by shared topics or destination.");
  await expect(page.locator(".hd-related-section .hd-result")).toHaveCount(4);
});

test("discovery context enters picker and selections only change deliberately", async ({ page }) => {
  await page.goto("/hotels/paloma-miami?topic=fine-dining&destination=miami");
  await page.locator(".hd-save-primary").click();
  await page.getByRole("dialog").getByRole("button", { name: "Start a piece" }).click();
  await page.getByRole("radio", { name: /^Comparison/ }).check();
  await page.getByRole("button", { name: "Create piece idea" }).click();
  await expect(page.getByRole("combobox", { name: "Topic", exact: true })).toHaveValue("fine-dining");
  await expect(page.getByRole("combobox", { name: "Destination", exact: true })).toHaveValue("miami");
  await expect(page.locator(".hd-picker-result")).toHaveCount(2);
  expect((await read(page)).drafts[0].hotelIds).toEqual(["paloma-miami"]);
  await page.getByRole("button", { name: "Add to project", exact: true }).click();
  expect((await read(page)).drafts[0].hotelIds).toEqual(["paloma-miami", "tideglass"]);
  await page.getByRole("button", { name: "← Back to hotel" }).click();
  await expect(page).toHaveURL(/\/hotels\/paloma-miami\?topic=fine-dining&destination=miami/);
});

test("invalid seeds, failed writes and corrupt storage never destroy earlier pieces", async ({ page }) => {
  await start(page);
  const before = await read(page);
  for (const hotel of ["not-a-hotel", ""]) {
    await page.goto(`/content/new?hotel=${hotel}`);
    await expect(page.getByRole("heading", { name: "This hotel is unavailable." })).toBeVisible();
    expect(await read(page)).toEqual(before);
  }
  await page.goto("/content/new?hotel=tideglass");
  await page.getByRole("radio", { name: /^News/ }).check();
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    (window as unknown as { restore: () => void }).restore = () => { Storage.prototype.setItem = original; };
    Storage.prototype.setItem = () => { throw new DOMException("Full", "QuotaExceededError"); };
  });
  await page.getByRole("button", { name: "Create piece idea" }).click();
  await expect(page.locator(".hd-content-error")).toContainText("not committed");
  expect(await read(page)).toEqual(before);
  await page.evaluate(() => (window as unknown as { restore: () => void }).restore());
  await page.getByRole("button", { name: "Create piece idea" }).click();
  expect((await read(page)).drafts).toHaveLength(2);
  await page.evaluate((key) => localStorage.setItem(key, "{broken"), key);
  await page.goto("/content/new?hotel=mercer-house");
  await expect(page.getByRole("button", { name: "Create piece idea" })).toBeDisabled();
  expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe("{broken");
});

test("delayed cross-tab edits reject stale writes without touching separate pieces", async ({ page, context }) => {
  await start(page);
  const firstId = (await read(page)).drafts[0].id;
  const stale = await context.newPage();
  await stale.addInitScript(() => window.addEventListener("storage", (event) => event.stopImmediatePropagation()));
  await stale.goto(`/content/new?draft=${firstId}`);
  await stale.getByText("Add a working title (optional)", { exact: true }).click();
  await page.getByText("Add a working title (optional)", { exact: true }).click();
  await page.getByLabel("Project title", { exact: true }).fill("Newer brief");
  const newer = await read(page);
  await stale.getByLabel("Project title", { exact: true }).fill("Stale brief");
  await expect(stale.locator(".hd-content-error")).toContainText("another tab");
  expect(await read(page)).toEqual(newer);
});

test("phone tablet desktop facts and image heart are readable and keyboard accessible", async ({ page }) => {
  for (const width of [320, 390, 820, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/hotels/mercer-house");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(await page.locator(".hd-save-primary").evaluate((button) => {
      const photo = document.querySelector(".hd-hotel-photo")!.getBoundingClientRect();
      const control = button.getBoundingClientRect();
      return control.top >= photo.top && control.bottom <= photo.bottom
        && control.left >= photo.left + photo.width / 2 && control.right <= photo.right;
    })).toBe(true);
    await expect(page.locator(".hd-fact-copy strong").first()).toBeVisible();
    await expect(page.locator(".hd-source").first()).toContainText("not verified");
    await page.evaluate(() => sessionStorage.removeItem("curacity:first-pdp-save-seen"));
    if (await page.locator(".hd-save-primary").getAttribute("aria-pressed") === "true") await page.locator(".hd-save-primary").click();
    await page.locator(".hd-save-primary").focus();
    await page.keyboard.press("Space");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Start a piece", exact: true }).click();
    await page.getByRole("radio", { name: /^Hotel Review/ }).focus();
    await page.keyboard.press("Space");
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("radio", { name: /^Comparison/ })).toBeChecked();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    expect(await read(page)).toBeNull();
  }
});

test("double create, reload and removed hotel selection never recreate or re-seed a piece", async ({ page }) => {
  await page.goto("/content/new?hotel=mercer-house");
  await page.getByRole("radio", { name: /^Hotel Review/ }).check();
  await page.getByRole("button", { name: "Create piece idea" }).evaluate((button: HTMLButtonElement) => { button.click(); button.click(); });
  await expect(page.getByRole("button", { name: "Start drafting" })).toBeVisible();
  expect((await read(page)).drafts).toHaveLength(1);
  await page.getByRole("button", { name: "Remove The Mercer House from project", exact: true }).click();
  await page.reload();
  expect((await read(page)).drafts[0].hotelIds).toEqual([]);
  await page.getByRole("button", { name: "My Activations", exact: true }).click();
  await page.getByRole("button", { name: "Continue gathering" }).click();
  expect((await read(page)).drafts[0].hotelIds).toEqual([]);
});
