import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { curatedOpportunities } from "../src/hotel-discovery/curatedOpportunities";
import { buildFactSheet, factCategories, factSourceIds, getPropertyReference, practicalFacts, referenceSources } from "../src/hotel-discovery/propertyReference";

// Isolate the factual reference from calendar reconciliation and sample assignments.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem("reference-test-seeded")) return;
    localStorage.clear();
    localStorage.setItem("curacity-mission-planning-v1", JSON.stringify({
      version: 1, revision: 1, hotelSetupVersion: 1, exampleTimelineVersion: 1, pastPublicationExamplesVersion: 1,
      periods: [], slots: [], definitions: [
        ["wellness", "Wellness & Spa"], ["fine-dining", "Fine Dining"],
        ["architecture", "Architecture & Design"], ["adventure", "Adventure"],
      ].map(([id, name]) => ({ id, name, kind: "topic", description: "", relatedIds: [], retired: false, source: "Test fixture" })),
    }));
    localStorage.setItem("curacity-awarded-activations-v1", JSON.stringify({ version: 1, articles: [] }));
    localStorage.setItem("reference-test-seeded", "true");
  });
});

for (const width of [390, 768, 1280]) {
  test(`both hotel detail experiences share readable facts and real downloads at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    for (const item of curatedOpportunities) {
      const hotelId = item.id.split(":")[0];
      const brand = item.topicId === "adventure" ? "open-air-journal" : "luxury-columnist";
      let groupedFacts = "";
      for (const grouped of [true, false]) {
        await page.goto(grouped
          ? `/?browse=hotels&hotel=${hotelId}&brand=${brand}`
          : `/hotels/${hotelId}?topic=${item.topicId}&brand=${brand}`);
        const reference = page.locator(".co-reference");
        const facts = reference.locator(".co-reference__facts");
        await expect(facts.locator("dt")).toHaveText([...factCategories]);
        await expect(facts.locator(".co-reference__fact")).toHaveCount(6);
        await expect(facts.locator(".co-reference__fact--profile")).toContainText("Hotel class: Not verified");
        await expect(facts.locator(".co-reference__fact--profile")).toContainText("Brand affiliation:");
        await expect(facts.locator(".co-reference__fact--profile")).toContainText("Opening date:");
        await expect(facts.locator(".co-reference__fact").last()).toContainText("Jan–Dec: Not verified");
        await expect(facts.locator(".co-reference__fact").last()).toContainText("Rate Range: Not verified");
        await expect(facts.locator(".co-reference__fact").last()).not.toContainText("Seasonal patterns:");
        await expect(facts.locator(".co-reference__fact > dd:first-of-type")).toHaveText(
          practicalFacts(getPropertyReference(hotelId)).map(fact => fact.value));
        for (const [index, fact] of practicalFacts(getPropertyReference(hotelId)).entries()) {
          const link = facts.locator(".co-reference__fact").nth(index).locator(".co-reference__fact-source a");
          const ids = factSourceIds(fact);
          await expect(link).toHaveCount(ids.length ? 1 : 0);
          if (ids.length) {
            await expect(link).toHaveText("Source", { useInnerText: true });
            await expect(link).toHaveAttribute("href", ids.length > 1 ? "#co-reference-sources-title" : referenceSources(item).find(source => source.id === ids[0])!.url);
            for (const id of ids) await expect(link).toHaveAttribute("title", new RegExp(referenceSources(item).find(source => source.id === id)!.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
          }
        }
        await expect(facts).not.toContainText(/Check.in|Check.out|Parking|Additional amenities/i);
        if (grouped) groupedFacts = await facts.innerText();
        else expect(await facts.innerText()).toBe(groupedFacts);
        for (const source of referenceSources(item)) {
          await expect(reference.locator(".co-reference__source-list").getByRole("link", { name: source.title, exact: false })).toHaveAttribute("href", source.url);
        }
        await expect(reference.locator(".co-reference__contact")).toContainText(getPropertyReference(hotelId).contact!.department);
        const contact = getPropertyReference(hotelId).contact!;
        const contactPanel = reference.locator(".co-reference__contact");
        const sidebar = reference.getByRole("complementary", { name: "Writer resources and hotel contact" });
        const assets = sidebar.locator(".co-reference__assets");
        await expect(assets.getByRole("heading", { name: "Asset Pack", exact: true })).toBeVisible();
        await expect(assets.getByRole("button", { name: /Press Kit/i })).toBeDisabled();
        await expect(assets.getByRole("button", { name: /Photo Library/i })).toBeDisabled();
        await expect(assets.getByRole("link")).toHaveCount(1);
        await expect(assets.getByRole("link", { name: "Download fact sheet", exact: true })).toHaveText(/Fact Sheet/);
        const resourceNames = await assets.locator("a, button").allTextContents();
        expect(resourceNames).toHaveLength(3);
        expect(resourceNames[0]).toMatch(/Press Kit/);
        expect(resourceNames[1]).toMatch(/Fact Sheet/);
        expect(resourceNames[2]).toMatch(/Photo Library/);
        const resourceSizes = await assets.locator("a, button").evaluateAll(nodes => nodes.map(node => ({
          height: node.getBoundingClientRect().height,
          fits: node.scrollWidth <= node.clientWidth + 1,
        })));
        expect(resourceSizes.every(row => row.height >= 44 && row.fits)).toBe(true);
        await expect(assets).not.toContainText(/Factual reference for|Hotel-supplied resources|hotel-issued media kit|illustrative|permission|provenance|fictional|demo/i);
        await expect(sidebar.locator(".co-reference__contact")).toHaveCount(1);
        const factsBounds = (await reference.locator(".co-reference__at-a-glance").boundingBox())!;
        const sidebarBounds = (await sidebar.boundingBox())!;
        const assetsBounds = (await assets.boundingBox())!;
        const contactBounds = (await contactPanel.boundingBox())!;
        if (width === 1280) {
          expect(sidebarBounds.x).toBeGreaterThanOrEqual(factsBounds.x + factsBounds.width);
          expect(Math.abs(sidebarBounds.y - factsBounds.y)).toBeLessThanOrEqual(1);
        } else {
          expect(sidebarBounds.y).toBeGreaterThanOrEqual(factsBounds.y + factsBounds.height);
          expect(Math.abs(sidebarBounds.x - factsBounds.x)).toBeLessThanOrEqual(1);
        }
        expect(contactBounds.y).toBeGreaterThanOrEqual(assetsBounds.y + assetsBounds.height);
        const sourcesBounds = (await reference.locator(".co-reference__sources").boundingBox())!;
        expect(sourcesBounds.y).toBeGreaterThanOrEqual(sidebarBounds.y + sidebarBounds.height);
        await expect(contactPanel.getByRole("heading", { name: contact.name, exact: true })).toBeVisible();
        await expect(contactPanel.getByRole("link", { name: contact.email, exact: true })).toHaveAttribute("href", `mailto:${contact.email}`);
        await expect(contactPanel).not.toContainText(/fictional|demo/i);
        await expect(contactPanel).not.toContainText(/Verified \d|OFFICIAL\s*DIRECTORY|Front Desk|Reservations|Telephone unavailable/);
        const textSizes = await reference.evaluate(node => [...node.querySelectorAll("*")]
          .filter(el => el.childElementCount === 0 && el.textContent?.trim())
          .map(el => ({ text: el.textContent, size: parseFloat(getComputedStyle(el).fontSize) })));
        expect(textSizes.filter(text => text.size < 14)).toEqual([]);
        const bodySizes = await reference.locator(".co-reference__fact > dd:first-of-type, .co-reference__intro, .co-reference__download-button")
          .evaluateAll(nodes => nodes.map(el => parseFloat(getComputedStyle(el).fontSize)));
        expect(bodySizes.every(size => size >= 16)).toBe(true);
        const bodyWeights = await facts.locator(".co-reference__fact-value")
          .evaluateAll(nodes => nodes.map(node => Number(getComputedStyle(node).fontWeight)));
        expect(bodyWeights.every(weight => weight === 400)).toBe(true);
        const emphasisWeights = await facts.locator(".co-reference__fact-value strong")
          .evaluateAll(nodes => nodes.map(node => Number(getComputedStyle(node).fontWeight)));
        expect(emphasisWeights.length).toBeGreaterThan(0);
        expect(emphasisWeights.every(weight => weight >= 600)).toBe(true);
        const expectedVenueNames = practicalFacts(getPropertyReference(hotelId)).find(fact => fact.label === "Restaurants & Bars")!.emphasis!;
        await expect(facts.locator(".co-reference__fact").nth(2).locator("strong")).toHaveText(expectedVenueNames);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        const cells = await facts.locator(".co-reference__fact").evaluateAll(nodes => nodes.map(el => {
          const rect = el.getBoundingClientRect();
          return { x: rect.x, y: rect.y, width: rect.width, fits: el.scrollWidth <= el.clientWidth + 1 };
        }));
        expect(cells.every(cell => cell.fits)).toBe(true);
        const firstRow = cells.filter(cell => Math.abs(cell.y - cells[0].y) < 1);
        expect(firstRow).toHaveLength(width === 390 ? 1 : width === 768 ? 2 : 3);
        expect(new Set(cells.map(cell => Math.round(cell.y))).size).toBe(width === 390 ? 6 : width === 768 ? 3 : 2);
        expect(Math.max(...cells.map(cell => cell.width)) - Math.min(...cells.map(cell => cell.width))).toBeLessThanOrEqual(1);
        if (hotelId === "lotte-new-york-palace") {
          await facts.locator(".co-reference__fact").nth(3).getByRole("link").click();
          await expect(reference.getByRole("heading", { name: "Official supporting sources", exact: true })).toBeInViewport();
        }
        const downloadLink = reference.getByRole("link", { name: "Download fact sheet" });
        const downloadEvent = page.waitForEvent("download");
        await downloadLink.click();
        const download = await downloadEvent;
        expect(await download.failure()).toBeNull();
        expect(download.suggestedFilename()).toBe(`${hotelId}-${item.topicId}-fact-sheet.txt`);
        expect(await readFile((await download.path())!, "utf8")).toBe(buildFactSheet(item));
        if (hotelId === "lotte-new-york-palace" && !grouped) {
          await reference.locator(".co-reference__layout").screenshot({ path: `generated-artifacts/property-resources-layout-${width}.jpg` });
          await facts.screenshot({ path: `generated-artifacts/property-facts-${width}.jpg` });
          await reference.locator(".co-reference__assets").screenshot({ path: `generated-artifacts/property-download-${width}.jpg` });
        }
      }
    }
    expect(errors).toEqual([]);
  });
}
