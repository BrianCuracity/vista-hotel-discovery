import { expect, test, type Page } from "@playwright/test";

const key = "curacity-content-projects-v1";
async function seed(page: Page, populated = false) {
  await page.goto("/");
  await page.evaluate(({ key, populated }) => {
    sessionStorage.setItem("curacity-preview-publisher", "afar");
    localStorage.setItem(key, JSON.stringify({
      version: 2, projects: [],
      drafts: populated ? [{ id: "workspace-idea", publisherId: "afar", title: "", purpose: { type: "review", other: "" }, hotelIds: [], expectedDate: "" }] : [],
    }));
  }, { key, populated });
  await page.goto("/content?view=workspace");
}
test("empty workspace has one start CTA, updated name and responsive navigation", async ({ page }) => {
  await seed(page);
  const start = page.getByRole("button", { name: "Start a content piece", exact: true });
  await expect(start).toHaveCount(1);
  await expect(page.locator(".hd-content-empty").getByRole("button", { name: "Start a content piece", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("My Activation Workspace");
  await expect(page.getByRole("navigation", { name: "Main navigation" }).getByRole("button", { name: "My Activations", exact: true })).toBeVisible();
  for (const width of [375, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }
  await start.click();
  await expect(page).toHaveURL(/\/content\/new$/);
});
test("populated workspace puts its sole start CTA in the toolbar", async ({ page }) => {
  await seed(page, true);
  await expect(page.getByRole("button", { name: "Start a content piece", exact: true })).toHaveCount(1);
  await expect(page.locator(".hd-content-toolbar").getByRole("button", { name: "Start a content piece", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Continue gathering", exact: true }).click();
  await expect(page.getByRole("button", { name: "← My Activation Workspace", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "← My Activation Workspace", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("My Activation Workspace");
});
