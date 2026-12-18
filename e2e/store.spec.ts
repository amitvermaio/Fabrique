import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /The Coastal\s*Edit/ }),
  ).toBeVisible();
});

test("the campaign opens and returns focus on Escape", async ({ page }) => {
  const trigger = page.getByRole("button", { name: "Explore the edit" });
  await trigger.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(page.locator("main img")).toHaveJSProperty("complete", true);
  expect(
    await page
      .locator("main img")
      .evaluate((img) => (img as HTMLImageElement).naturalWidth),
  ).toBeGreaterThan(0);
  await page.screenshot({
    path: test.info().outputPath("store.png"),
    fullPage: true,
    scale: "css",
  });
});

test("navigation fits the viewport and opens the materials story", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("navigation").getByText("Materials").click();
  await expect(
    page.getByRole("dialog", { name: "Texture and drape" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("theme persists and the empty cart provides feedback", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Toggle dark mode" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("button", { name: /Cart/ }).click();
  await expect(page.getByText("Your cart is empty.")).toBeVisible();
});
