import { expect, test } from "@playwright/test";

test("search, saved and related cards share the PDP photo heart without opening the hotel", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  for (const width of [390, 820, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/discover?topic=wellness");
    const card = page.locator(".hd-result").filter({ has: page.getByRole("button", { name: "View The Mercer House", exact: true }) });
    const heart = card.locator(".hd-card-save");
    const before = page.url();
    const image = await card.locator(".hd-result-image-wrap").boundingBox();
    const button = await heart.boundingBox();
    expect(image).not.toBeNull();
    expect(button).not.toBeNull();
    expect(button!.x).toBeGreaterThan(image!.x + image!.width / 2);
    expect(button!.y).toBeGreaterThanOrEqual(image!.y);
    expect(button!.y + button!.height).toBeLessThan(image!.y + image!.height);
    expect(button!.width).toBeGreaterThanOrEqual(44);
    await expect(heart).toHaveAttribute("aria-pressed", "false");
    await heart.focus();
    await page.keyboard.press("Enter");
    await expect(heart).toHaveAttribute("aria-pressed", "true");
    expect(page.url()).toBe(before);
    const style = await heart.evaluate((el) => {
      const css = getComputedStyle(el);
      return [css.width, css.height, css.borderRadius, css.backgroundColor, css.color];
    });
    await page.goto("/saved");
    const savedHeart = page.getByRole("button", { name: "Remove The Mercer House from saved hotels", exact: true });
    await expect(savedHeart).toHaveAttribute("aria-pressed", "true");
    expect(await savedHeart.evaluate((el) => {
      const css = getComputedStyle(el);
      return [css.width, css.height, css.borderRadius, css.backgroundColor, css.color];
    })).toEqual(style);
    await page.goto("/hotels/mercer-house?topic=wellness");
    const detailHeart = page.locator(".hd-save-primary");
    expect(await detailHeart.evaluate((el) => {
      const css = getComputedStyle(el);
      return [css.width, css.height, css.borderRadius, css.backgroundColor, css.color];
    })).toEqual(style);
    await expect(page.locator(".hd-related-section .hd-result").first().locator(".hd-result-image-wrap .hd-card-save")).toBeVisible();
    await detailHeart.click();
    await expect(detailHeart).toHaveAttribute("aria-pressed", "false");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("chosen-topic distinction is prominent and separate from other hotel topics", async ({ page }) => {
  await page.goto("/hotels/mercer-house?topic=wellness");
  await expect(page.getByRole("heading", { name: "Why this hotel stands out for Wellness" })).toBeVisible();
  const lead = page.locator("#hotel-topic-wellness");
  await expect(lead.locator("strong")).toContainText("bathing suite");
  const others = page.getByRole("heading", { name: "Other topics at this hotel" }).locator("xpath=ancestor::section[1]");
  await expect(others).toContainText("Fine Dining");
  await expect(others).not.toContainText("bathing suite");
  await expect(others.locator(".hd-topic-chip").filter({ hasText: "Wellness & Spa" })).toHaveCount(0);
  expect(await lead.evaluate((el) => el.getBoundingClientRect().top)).toBeLessThan(
    await page.locator(".hd-property-facts").evaluate((el) => el.getBoundingClientRect().top),
  );
  await expect(page.locator("#hotel-topic-wellness")).toHaveCount(1);
  await expect(page.locator("#hotel-topic-fine-dining")).toHaveCount(1);
  await page.goto("/hotels/mercer-house");
  await expect(page.locator(".hd-lead-topic .hd-eyebrow")).toHaveText("Featured topic");
  await page.goto("/hotels/mercer-house?topic=adventure");
  await expect(page.locator("main")).toContainText("no recorded association for the requested topic");
});
