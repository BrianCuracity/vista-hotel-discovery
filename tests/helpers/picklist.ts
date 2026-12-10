import { expect, type Locator } from "@playwright/test";

/** Select by stable value while exercising the visible, accessible control. */
export async function chooseOption(control: Locator, value: string) {
  if (await control.evaluate(element => element.tagName === "SELECT")) {
    await control.selectOption(value);
    return;
  }
  await control.click();
  await control.locator("..").locator(`[role="option"][data-value=${JSON.stringify(value)}]`).click();
}

export async function expectOption(control: Locator, value: string) {
  if (await control.evaluate(element => element.tagName === "SELECT")) {
    await expect(control).toHaveValue(value);
  } else {
    await expect(control).toHaveAttribute("data-value", value);
  }
}
