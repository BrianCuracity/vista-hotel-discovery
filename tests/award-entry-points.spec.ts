import { expect, test } from "@playwright/test";

const contentKey = "curacity-content-projects-v1";
const savedKey = "curacity-discovery-saved-hotels";
const awardsKey = "curacity-awarded-activations-v1";

for (const width of [390, 768, 1280]) {
  test(`Saved Hotels stays a bookmark collection, including old selection URLs at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.evaluate(key => localStorage.setItem(key, JSON.stringify(["mercer-house", "tideglass"])), savedKey);
    const contentBefore = await page.evaluate(key => localStorage.getItem(key), contentKey);
    for (const view of ["topic", "destination", "all"]) {
      await page.goto(`/saved?view=${view}&selection=1&selected=mercer-house`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Saved Hotels");
      await expect(page).not.toHaveURL(/selection=|selected=/);
      await expect(page.getByRole("checkbox")).toHaveCount(0);
      await expect(page.getByRole("button", { name: /start a piece|continue with selected/i })).toHaveCount(0);
      await expect(page.getByText("Bookmarks are not awards", { exact: false })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    await page.getByRole("button", { name: "View My Activations", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("My Activations");
    expect(await page.evaluate(key => localStorage.getItem(key), contentKey)).toBe(contentBefore);
    expect(await page.evaluate(key => localStorage.getItem(key), awardsKey)).toBeNull();
    expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), savedKey)).toEqual(["mercer-house", "tideglass"]);
  });
}

test("hotel save prompts lead to awards without creating an assignment or planning draft", async ({ page }) => {
  await page.goto("/hotels/mercer-house?topic=fine-dining");
  await page.locator(".hd-save-primary").focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Keep exploring" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("button", { name: "View My Activations" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.locator(".hd-save-primary")).toBeFocused();
  await page.getByRole("button", { name: "View My Activations", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("My Activations");
  expect(await page.evaluate(key => localStorage.getItem(key), awardsKey)).toBeNull();
  expect(await page.evaluate(key => localStorage.getItem(key), contentKey)).toBeNull();
  await page.goto("/hotels/tideglass");
  await page.locator(".hd-save-primary").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Start a piece", exact: true })).toHaveCount(0);
});

test("old seeded new-work links never create a draft or an award", async ({ page }) => {
  for (const path of [
    "/content/new?hotel=mercer-house&hotel=tideglass&returnTo=%2Fsaved",
    "/content/new?hotel=unknown&purpose=review",
    "/content?view=workspace", "/content/new?tab=past",
  ]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("My Activations");
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expect(page.getByRole("checkbox")).toHaveCount(0);
    expect(await page.evaluate(key => localStorage.getItem(key), contentKey)).toBeNull();
    expect(await page.evaluate(key => localStorage.getItem(key), awardsKey)).toBeNull();
  }
});
