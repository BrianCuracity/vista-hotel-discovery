import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

const group = "/__mockup/preview/topic-discovery/";
const sizes = [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1280, height: 1000 }];
const variants = ["CategoryExplorer", "TopicDirectory", "EditorialDiscovery"];
const familyId = "b4f63928-924c-4e2c-a956-9000ecf5e47f";
const oceanId = "3f752590-dc82-4355-af0d-7a2c358dfe73";

async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

async function allTopics(page: Page, name: string) {
  await page.getByRole("button", { name: name === "CategoryExplorer" ? /Browse all \d+ topics/ : /All (hotels|cruises) topics/ }).click();
}

for (const name of variants) for (const size of sizes) {
  test(`${name} works at ${size.width}px`, async ({ page }) => {
    await page.setViewportSize(size);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
    await page.goto(group + name);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByLabel("Taxonomy domain")).toHaveValue("Hotels");
    await noOverflow(page);
    if (name === "EditorialDiscovery") {
      await expect(page.locator(".ed-editorial-card")).toHaveCount(3);
      await expect(page.locator(".ed-prototype-note")).toContainText("Prototype choices only");
      for (const image of await page.locator(".ed-editorial-image").all()) {
        await image.scrollIntoViewIfNeeded();
        await expect.poll(() => image.evaluate((element) =>
          element instanceof HTMLImageElement && element.complete && element.naturalWidth > 0)).toBe(true);
        await expect(image).toHaveCSS("position", "relative");
      }
    }
    await allTopics(page, name);
    await expect(page.locator(".td-topic")).toHaveCount(120);
    expect(new Set(await page.locator(".td-topic").evaluateAll((buttons) => buttons.map((button) => button.getAttribute("data-topic-id")))).size).toBe(120);
    await noOverflow(page);

    const categoryNav = page.getByRole("navigation", { name: /topic categories/ });
    if (name === "CategoryExplorer") {
      await page.getByRole("button", { name: "All categories", exact: true }).click();
      await page.getByRole("navigation", { name: "Hotels topic categories", exact: true }).getByRole("button", { name: /Rooms & Suites/ }).click();
    } else {
      await categoryNav.getByRole("button", { name: /Rooms & Suites/ }).click();
    }
    await expect(page.locator(".td-topic")).toHaveCount(18);
    await page.locator(`[data-topic-id="${oceanId}"]`).click();
    await expect(page.locator(".td-selection")).toBeFocused();
    await expect(page.locator(".td-selection")).toContainText("Ocean-View Rooms");
    await page.locator(".td-selection summary").click();
    await expect(page.locator(".td-selection")).toContainText(oceanId);
    await expect(page.locator(".td-selection")).toContainText("88c92dc4-af74-40a0-9515-733c97b97e49");
    await page.getByRole("button", { name: "Back to topics", exact: true }).click();
    await expect(page.locator(".td-topic")).toHaveCount(18);
    // Searching from a focused category must still search the complete hotel set.
    const search = page.getByRole("searchbox", { name: "Search topics and categories" });
    await search.fill("family");
    await expect(page.locator(".td-topic")).toHaveCount(4);
    await expect(page.locator(".td-topic")).toContainText([
      "Family-Friendly Hotels & Resorts", "Family Travel", "Family Reunions", "Multi-Room Family Suites",
    ]);
    const travel = page.locator(`[data-topic-id="${familyId}"]`);
    await expect(travel).toContainText("Travelers & Trips");
    if (name === "TopicDirectory" && size.width > 760) {
      await expect(travel.locator("..").locator(".td-dir-row-context")).toBeVisible();
    } else await expect(travel.locator("small")).toBeVisible();
    await search.press("Enter");
    await expect(page.locator(".td-topic").first()).toBeFocused();
    await travel.click();
    await page.locator(".td-selection summary").click();
    await expect(page.locator(".td-selection")).toContainText(familyId);
    await expect(page.locator(".td-selection")).toContainText("Traveler & Trip Types");
    await search.press("Escape");
    await expect(search).toHaveValue("");
    await search.fill("ocean-view");
    await expect(page.locator(".td-topic")).toHaveCount(2);
    await expect(page.locator(".td-topic")).toContainText(["Ocean-View Hotels", "Ocean-View Rooms"]);
    await search.fill("Property Amenities, Views & Services");
    await expect(page.locator(".td-topic")).toHaveCount(8);
    await search.fill("Amenities, Views & Service");
    await expect(page.locator(".td-topic")).toHaveCount(8);
    await search.fill("no-such-angle-xyz");
    await expect(page.getByRole("heading", { name: "No matching topics." })).toBeVisible();
    await page.getByRole("button", { name: "Reset search and category" }).click();
    await expect(search).toHaveValue("");
    await allTopics(page, name);
    await search.fill("Extended-Stay");
    await expect(page.locator(".td-topic")).toHaveCount(1);
    await expect(page.locator(".td-topic")).toContainText("Extended-Stay Hotels & Aparthotels");
    await noOverflow(page);

    await page.getByLabel("Taxonomy domain").selectOption("Cruises");
    await allTopics(page, name);
    await expect(page.locator(".td-topic")).toHaveCount(21);
    expect(await page.locator(".td-topic").evaluateAll((buttons) => buttons.every((button) => !button.textContent?.includes("Hotel")))).toBe(true);
    await search.fill("cruise");
    await expect(page.locator(".td-topic")).toHaveCount(21);
    await page.getByLabel("Taxonomy domain").selectOption("Hotels");
    await expect(search).toHaveValue("");
    await page.locator(".td-naming summary").click();
    await expect(page.locator(".td-naming-grid article")).toHaveCount(14);
    await expect(page.locator(".td-naming")).toContainText("Cruise Onboard Experience");
    await expect(page.locator(".td-naming")).toContainText("Hotels · 18");
    await noOverflow(page);
    await page.screenshot({ path: `generated-artifacts/topic-discovery/${name}-${size.width}.png`, fullPage: false });
    expect(errors).toEqual([]);
  });
}

test("Current is an exact extracted topic reference with local-only handlers", async ({ page, context }) => {
  const source = readFileSync("src/hotel-discovery/DiscoveryApp.tsx", "utf8");
  const extracted = readFileSync("artifacts/mockup-sandbox/src/components/mockups/topic-discovery/_shared/CollectionPage.tsx", "utf8");
  expect(extracted.slice(extracted.indexOf("export function CollectionPage")).trim())
    .toBe(source.slice(source.indexOf("function CollectionPage"), source.indexOf("function HotelDetail")).replace("function CollectionPage", "export function CollectionPage").trim());
  const live = await context.newPage();
  const metrics = async (target: Page) => target.evaluate(async () => {
    await document.fonts.ready;
    return Array.from(document.querySelectorAll(".hd-header, .hd-page-head h1, .hd-page-head, .hd-collection-card, .hd-collection-copy h2")).map((element) => {
      const rect = element.getBoundingClientRect(), css = getComputedStyle(element);
      return { x: rect.x, y: rect.y, w: rect.width, h: rect.height, font: css.fontFamily, size: css.fontSize, line: css.lineHeight };
    });
  });
  for (const size of sizes) {
    await page.setViewportSize(size);
    await live.setViewportSize(size);
    await page.goto(group + "Current");
    await live.goto("/topics");
    await expect(page.locator(".hd-collection-card")).toHaveCount(6);
    expect(await metrics(page)).toEqual(await metrics(live));
  }
  await page.locator(".hd-collection-card").first().click();
  await expect(page.getByRole("status")).toContainText("Selected demo topic: Fine Dining");
  await page.getByRole("link", { name: "Original experience" }).click();
  expect(page.url()).toContain(group + "Current");
  await live.close();
});

test("Supplied exports are preserved byte-for-byte in shared prototype data", () => {
  for (const [source, copy] of [
    ["official-categories-production_1791985432859.csv", "categories.csv"],
    ["official-topics-production_1791985439859.csv", "topics.csv"],
  ]) expect(readFileSync(`artifacts/mockup-sandbox/src/components/mockups/topic-discovery/_shared/${copy}`))
    .toEqual(readFileSync(`attached_assets/${source}`));
});
