import { expect, test } from "@playwright/test";

const key = "curacity-content-projects-v1";

for (const width of [390, 768, 1280]) {
  test(`untitled piece inherits profile publisher at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => sessionStorage.setItem("curacity-preview-publisher", "afar"));
    await page.goto("/profile");
    await expect(page.locator(".hd-profile-panel > p").first()).toContainText("AFAR");
    await page.goto("/hotels/mercer-house");
    await page.getByRole("button", { name: "Save The Mercer House", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Start a piece", exact: true }).click();
    await expect(page.getByRole("combobox", { name: /publisher/i })).toHaveCount(0);
    await page.getByRole("radio", { name: /^Hotel Review/ }).check();
    await page.getByRole("button", { name: "Create piece idea" }).click();
    await expect(page.getByLabel("Project title", { exact: true })).toHaveValue("");
    await page.getByLabel(/^Expected publication date/).fill("2027-01-01");
    await page.getByRole("button", { name: "Start drafting", exact: true }).click();
    await expect(page.locator(".hd-content-stages [aria-current=step]")).toContainText("In progress");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Hotel Review");
    const project = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).projects[0], key);
    expect(project.publisherId).toBe("afar");
    expect(project.title).toBe("");
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Hotel Review");
    await page.getByRole("button", { name: "My Activations", exact: true }).click();
    await expect(page.locator(".hd-project-row")).toContainText("AFAR");
    await expect(page.locator(".hd-project-row")).toContainText("Hotel Review · The Mercer House");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

test("missing publisher profile blocks claiming but preserves the unclaimed draft", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("curacity-preview-publisher", "invalid"));
  await page.goto("/content/new");
  await page.getByRole("radio", { name: /^Hotel Review/ }).check();
  await page.getByRole("button", { name: "Create piece idea" }).click();
  await page.getByText("Add a working title (optional)", { exact: true }).click();
  await page.getByLabel("Project title", { exact: true }).fill("An idea still worth keeping");
  await page.getByRole("button", { name: "Start drafting", exact: true }).click();
  await expect(page.getByText(/publisher profile is unavailable/).first()).toBeVisible();
  const state = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), key);
  expect(state.projects).toEqual([]);
  expect(state.drafts[0].title).toBe("An idea still worth keeping");
});

test("claim uses current profile instead of an old draft's publisher", async ({ page }) => {
  await page.goto("/content/new");
  await page.getByRole("radio", { name: /^Hotel Review/ }).check();
  await page.getByRole("button", { name: "Create piece idea" }).click();
  await page.getByText("Add a working title (optional)", { exact: true }).click();
  await page.getByLabel("Project title", { exact: true }).fill("Draft under previous identity");
  await page.evaluate((key) => {
    const state = JSON.parse(localStorage.getItem(key)!);
    state.drafts[0].publisherId = "afar";
    localStorage.setItem(key, JSON.stringify(state));
    sessionStorage.setItem("curacity-preview-publisher", "vogue");
  }, key);
  await page.reload();
  await page.getByRole("radio", { name: /^Hotel Review/ }).check();
  await page.getByLabel(/^Expected publication date/).fill("2027-01-01");
  await page.getByRole("combobox", { name: "Search hotels, topics, or destinations" }).fill("The Mercer House");
  await page.getByRole("button", { name: "Explore", exact: true }).click();
  await page.getByRole("button", { name: "Add to project", exact: true }).click();
  await page.getByRole("button", { name: "Start drafting", exact: true }).click();
  await expect(page.locator(".hd-content-stages [aria-current=step]")).toContainText("In progress");
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).projects[0].publisherId, key)).toBe("vogue");
});
