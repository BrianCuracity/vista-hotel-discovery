import { test, expect, type Page } from "@playwright/test";
import { chooseOption } from "./helpers/picklist";

const key = "curacity-mission-planning-v1";
const period = { id: "annual", hotelId: "mercer-house", start: "2026-01-01", end: "2026-12-31", tier: "Select", bonuses: [], history: [], reservationsInitialized: true };
async function seed(page: Page, periods: unknown[] = [period]) {
  await page.clock.setFixedTime(new Date("2026-11-04T15:00:00Z"));
  await page.goto("/");
  await page.evaluate(({ key, periods }) => {
    localStorage.clear();
    localStorage.setItem(key, JSON.stringify({ version: 1, revision: 1, hotelSetupVersion: 1, periods, slots: [],
      definitions: [{ id: "fine-dining", kind: "topic", name: "Fine Dining", description: "Discovery fixture", relatedIds: [], retired: false, source: "Existing discovery topic" }] }));
    localStorage.setItem("curacity-awarded-activations-v1", '{"version":1,"articles":[]}');
    localStorage.setItem("curacity-content-projects-v1", '{"version":2,"projects":[],"drafts":[]}');
  }, { key, periods });
  await page.goto("/mission-control");
}
const stored = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), key);
const manage = (page: Page) => page.getByText("Manage annual ledgers, entitlement and history", { exact: true }).click();

for (const entry of ["annual", "upcoming"]) {
  test(`${entry} bookmark retains entitlement management through the unified Plan`, async ({ page }) => {
    const anniversary = { ...period, start: "2026-11-03", end: "2027-11-02", tier: "Elite" };
    await seed(page, [anniversary]);
    await page.goto(`/mission-control?section=${entry}`);
    await page.getByRole("button", { name: "Plan", exact: true }).click();
    await manage(page);
    await page.getByRole("button", { name: "Suggest remaining slots", exact: true }).click();
    await expect.poll(async () => (await stored(page)).slots.length).toBe(12);
    const state = await stored(page);
    expect(new Set(state.slots.map((s: { planningMonth: string }) => s.planningMonth)).size).toBe(11);
    expect(state.slots.every((s: { planningMonth: string; target: string; boundaryConfirmed?: boolean }) =>
      s.target === "" && !s.boundaryConfirmed && s.planningMonth >= "2026-12" && s.planningMonth <= "2027-10")).toBe(true);
    await page.reload();
    expect((await stored(page)).slots).toEqual(state.slots);
  });
}
test("Taxonomies remains separate and saved intent edits survive navigation and browser history", async ({ page }) => {
  await seed(page);
  page.on("dialog", d => d.accept());
  await page.getByRole("navigation", { name: "Mission Control sections" }).getByRole("button", { name: /Taxonomies/ }).click();
  await expect(page.getByRole("heading", { name: "Taxonomies", exact: true })).toBeVisible();
  await page.getByLabel("Search definitions").fill("Hotel & Accommodation Types");
  await expect(page.getByText("05a801d7-e1d1-4072-a833-14fd1130453e", { exact: false })).toBeVisible();
  await page.getByLabel("Search definitions").fill("");
  await page.getByRole("button", { name: "Publisher Intent Groups", exact: true }).click();
  await page.getByRole("button", { name: "Add intent", exact: true }).click();
  await page.getByLabel("Name", { exact: true }).fill("Staff dining audience");
  await page.getByLabel("Description").fill("Staff-defined editorial audience");
  await page.getByRole("checkbox", { name: /^Fine Dining / }).check();
  await page.getByRole("button", { name: "Save definition", exact: true }).click();
  const row = page.locator(".mp-row").filter({ has: page.getByText("Staff dining audience", { exact: true }) });
  await row.getByRole("button", { name: "Retire", exact: true }).click();
  await expect(row.getByText("Retired", { exact: true })).toBeVisible();
  await page.getByRole("navigation", { name: "Mission Control sections" }).getByRole("button", { name: /Activations/ }).click();
  await expect(page.getByRole("heading", { name: "Activations", exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Taxonomies", exact: true })).toBeVisible();
  await page.goForward();
  await expect(page.getByRole("heading", { name: "Activations", exact: true })).toBeVisible();
  await page.reload();
  expect((await stored(page)).definitions.find((d: { name: string }) => d.name === "Staff dining audience").retired).toBe(true);
});
test("annual setup, reasoned bonus and following-year capacity remain independent", async ({ page }) => {
  await seed(page, []);
  page.on("dialog", d => d.accept());
  await manage(page);
  await page.getByRole("button", { name: "Set up annual ledger" }).click();
  const form = page.locator(".mp-panel").filter({ has: page.getByRole("heading", { name: "Set hotel and annual boundary", exact: true }) }).last();
  await chooseOption(form.getByLabel("Hotel", { exact: true }), "mercer-house");
  await chooseOption(page.getByLabel("Publication tier"), "Select");
  await page.getByRole("button", { name: "Create annual ledger" }).click();
  await page.getByLabel("Count", { exact: true }).fill("2");
  await page.getByLabel("Reason", { exact: true }).fill("Launch coverage");
  await page.getByRole("button", { name: "Record bonus" }).click();
  await expect(page.getByText("Bonus recorded with reason and history.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Set up annual ledger" }).click();
  await chooseOption(form.getByLabel("Hotel", { exact: true }), "mercer-house");
  await page.getByLabel("Annual start").fill("2027-01-01");
  await chooseOption(page.getByLabel("Publication tier"), "Premier");
  await page.getByRole("button", { name: "Create annual ledger" }).click();
  await expect.poll(async () => (await stored(page)).periods.length).toBe(2);
  const state = await stored(page);
  expect(state.periods[0].bonuses[0].amount).toBe(2);
  expect(state.periods[1].bonuses).toHaveLength(0);
});
test("stale taxonomy edits do not overwrite another staff tab's saved change", async ({ page, context }) => {
  await seed(page);
  await page.goto("/mission-control?section=taxonomies");
  await page.getByLabel("Search definitions").fill("Fine Dining");
  await page.locator(".mp-row").filter({ hasText: "Existing discovery topic" }).getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Name", { exact: true }).fill("Unsaved stale name");
  const other = await context.newPage();
  await other.goto("/mission-control");
  await other.evaluate(key => {
    const state = JSON.parse(localStorage.getItem(key)!);
    state.revision += 1; state.definitions[0].description = "Other tab edit";
    localStorage.setItem(key, JSON.stringify(state));
  }, key);
  await page.getByRole("button", { name: "Save definition", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Planning data changed" }).first()).toBeVisible();
  expect((await stored(page)).definitions[0].name).toBe("Fine Dining");
  expect((await stored(page)).definitions[0].description).toBe("Other tab edit");
});
test("corrupt and denied planning storage keep existing saved records intact", async ({ page }) => {
  await seed(page);
  await page.evaluate(key => localStorage.setItem(key, "{broken"), key);
  await page.goto("/mission-control?section=annual");
  await manage(page);
  await expect(page.getByRole("button", { name: "Set up annual ledger" })).toBeDisabled();
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe("{broken");
  await page.evaluate(({ key, period }) => localStorage.setItem(key, JSON.stringify({ version: 1, revision: 1, hotelSetupVersion: 1, periods: [period], slots: [], definitions: [] })), { key, period });
  await page.reload();
  await manage(page);
  const before = await stored(page);
  await page.getByLabel("Count", { exact: true }).fill("1");
  await page.getByLabel("Reason", { exact: true }).fill("Denied write");
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException("Denied", "QuotaExceededError"); }; });
  page.on("dialog", d => d.accept());
  await page.getByRole("button", { name: "Record bonus" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Browser storage denied" }).first()).toBeVisible();
  expect(await stored(page)).toEqual(before);
});
