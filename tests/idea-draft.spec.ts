import { test, expect } from "@playwright/test";

for (const width of [390, 768, 1280]) {
  test(`idea-only draft can be found and resumed at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/content");
    await expect(page.getByRole("button", { name: "Continue gathering", exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "Start a content piece", exact: true }).click();
    await page.getByRole("radio", { name: /^Curated List/ }).check();
    await page.getByRole("button", { name: "Create piece idea" }).click();
    await page.getByText("Add a working title (optional)", { exact: true }).click();
    await expect(page.locator(".hd-content-submit .hd-content-validation")).toHaveCount(0);
    await page.getByLabel("Project title", { exact: true }).fill("Best family hotels in Charleston");
    await page.reload();
    await expect(page.getByLabel("Project title", { exact: true })).toHaveValue("Best family hotels in Charleston");
    await expect(page.locator(".hd-content-submit .hd-content-validation")).toHaveCount(0);
    await expect(page.getByLabel(/^Expected publication date/)).toHaveValue("");
    await expect(page.getByRole("radio", { name: /^Curated List/ })).toBeChecked();
    await expect(page.getByRole("button", { name: "Remove from project", exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "My Activations", exact: true }).click();
    await expect(page.getByText("Best family hotels in Charleston", { exact: true })).toBeVisible();
    await page.getByLabel("Filter by preview publisher").selectOption("afar");
    await expect(page.getByText("Best family hotels in Charleston", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Continue gathering", exact: true }).first().click();
    await expect(page.getByLabel("Project title", { exact: true })).toHaveValue("Best family hotels in Charleston");
    await page.getByRole("button", { name: "Start drafting", exact: true }).click();
    await expect(page.locator(".hd-content-submit .hd-content-validation")).toContainText("require at least two hotels");
    await expect(page).toHaveURL(/\/content\/new/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.getByRole("button", { name: "My Activations", exact: true }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

test("an empty draft has a useful fallback title without becoming a claimed project", async ({ page }) => {
  await page.goto("/content/new");
  await page.getByRole("radio", { name: /^Feature\/Profile/ }).check();
  await page.getByRole("button", { name: "Create piece idea" }).click();
  await page.getByRole("button", { name: "My Activations", exact: true }).click();
  await expect(page.locator(".hd-content-draft-card")).toContainText("Feature/Profile");
  await expect(page.locator(".hd-project-row")).toHaveCount(0);
  await page.getByRole("button", { name: "Continue gathering", exact: true }).first().click();
  await expect(page.getByLabel("Project title", { exact: true })).toHaveValue("");
});
