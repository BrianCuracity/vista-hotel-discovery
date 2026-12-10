import { expect, test } from "@playwright/test";

test("profile is an out-of-scope role-dependent placeholder", async ({ page }) => {
  await page.goto("/profile");
  await expect(page.getByRole("heading", { name: "User Profile", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Placeholder · outside project scope" })).toBeVisible();
  await expect(page.locator("main")).toContainText("depend on the user’s role within their organization");
  await expect(page.locator("main").getByRole("button")).toHaveCount(0);
  await expect(page.locator("main").getByRole("textbox")).toHaveCount(0);
  await expect(page.getByText(/Active publisher|Profile context|Privacy note|local field notebook/)).toHaveCount(0);
});
