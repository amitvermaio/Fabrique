import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /The Coastal\s*Edit/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Featured collections" }),
  ).toBeVisible({ timeout: 20000 });
});

test("shop the campaign and restore focus", async ({ page }) => {
  const trigger = page.getByRole("button", { name: "Shop the edit" });
  await trigger.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("article").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
});

test("shop controls persist across visits", async ({ page }) => {
  const shelf = page.getByRole("region", { name: "New arrivals" });
  const card = shelf.getByRole("article").first();
  const favorite = card.getByRole("button", { name: /wishlist/ });
  await favorite.click();
  await expect(favorite).toHaveAttribute("aria-pressed", "true");
  await card.getByRole("button", { name: /Quick view/ }).click();
  await page.getByRole("button", { name: "Add to cart" }).click();
  await expect(page.getByRole("button", { name: "Cart, 1 item" })).toBeVisible({
    timeout: 10000,
  });
  await page.reload();
  await page.getByRole("button", { name: "Cart, 1 item" }).click();
  await page.getByRole("button", { name: /Increase/ }).click();
  await page.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("Your cart is empty.")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Wishlist", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("article")).toHaveCount(1);
});

test("seeded photos load locally and retry with a smaller source on failure", async ({
  page,
}) => {
  const card = page.locator("#arrivals article").first();
  await card.scrollIntoViewIfNeeded();
  await expect(card.locator("img")).toHaveAttribute("src", /%2Fcatalog%2F/);
  await card
    .locator("img")
    .evaluate((img) => (img as HTMLImageElement).decode());
  await page.route("**/_next/image?*", (route) => {
    const src = new URL(route.request().url()).searchParams.get("url");
    if (src?.startsWith("/catalog/")) return route.abort();
    if (src?.startsWith("https://images.unsplash.com/"))
      return route.fulfill({
        path: "public/catalog/accessories.png",
        contentType: "image/png",
      });
    return route.continue();
  });
  await page.reload();
  await card.scrollIntoViewIfNeeded();
  await expect(card.locator("img")).toHaveAttribute("src", /w%3D480/);
});

test("navigation, search and newsletter validation", async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  if (isMobile) await page.getByRole("button", { name: "Menu" }).click();
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "New arrivals" })
    .click();
  await expect(page).toHaveURL(/\/new-arrivals$/);
  await page.goto("/");
  await page.locator("#arrivals").scrollIntoViewIfNeeded();
  await expect(page.locator("#arrivals")).toBeInViewport();
  await page.evaluate(() => window.scrollBy(0, -400));
  await expect(page.getByRole("banner")).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page.getByRole("combobox", { name: "Search products" }).fill("trench");
  await expect(
    page.getByRole("dialog").getByText("Coastal Trench Coat"),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Subscribe" }).click();
  await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("reduced motion and accessibility", async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(page.locator("canvas")).toHaveCount(0);
  if (!isMobile) {
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      violations.map((v) => [v.id, v.nodes.slice(0, 2).map((n) => n.target)]),
    ).toEqual([]);
  }
});

test("campaign renders across device sizes", async ({ page, isMobile }) => {
  await page.evaluate(() => document.fonts.ready);
  await page
    .locator("main img")
    .first()
    .evaluate((image) => (image as HTMLImageElement).decode());
  const capable = await page.evaluate(() => {
    const device = navigator as Navigator & { deviceMemory?: number };
    return (
      (device.deviceMemory ?? 8) >= 4 &&
      navigator.hardwareConcurrency >= 4 &&
      matchMedia(
        "(min-width:1024px) and (pointer:fine) and (prefers-reduced-motion:no-preference)",
      ).matches &&
      !!document
        .createElement("canvas")
        .getContext("webgl2", { failIfMajorPerformanceCaveat: true })
    );
  });
  if (!isMobile && capable) {
    await expect(page.locator("canvas")).toBeVisible({ timeout: 15000 });
    await page.mouse.move(200, 200);
    await expect(page.locator("main img").first()).toHaveCSS(
      "transform",
      /matrix/,
    );
  } else await expect(page.locator("canvas")).toHaveCount(0);
  await page.screenshot({
    path: test.info().outputPath("campaign.png"),
    scale: "css",
  });
  if (!isMobile && capable) {
    await page.getByRole("button", { name: "Pause animation" }).click();
    await expect(page.locator("canvas")).toHaveCount(0);
  }
});

test("footer signature respects motion and spans the page", async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({
    reducedMotion: isMobile ? "reduce" : "no-preference",
  });
  await page.goto("/shop");
  const footer = page.getByRole("contentinfo");
  await expect(
    footer.getByRole("textbox", { name: "Newsletter email" }),
  ).toBeVisible();
  const signature = footer
    .locator('[aria-hidden="true"]')
    .filter({ hasText: "Fabrique" });
  const light = signature.locator("rect").last();
  await signature.scrollIntoViewIfNeeded();
  expect(
    await signature.evaluate(
      (node) =>
        node.clientWidth === document.documentElement.clientWidth &&
        document.documentElement.scrollWidth === node.clientWidth,
    ),
  ).toBe(true);
  if (isMobile) {
    await expect(light).toHaveCSS("animation-name", "none");
  } else {
    await expect(light).toHaveCSS("animation-duration", "5s");
    await expect(light).toHaveCSS("animation-iteration-count", "infinite");
    await expect(light).toHaveCSS("animation-play-state", "running");
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(signature).not.toBeInViewport();
    await expect(light).toHaveCSS("animation-play-state", "paused");
    await signature.scrollIntoViewIfNeeded();
    await expect(light).toHaveCSS("animation-play-state", "running");
  }
});
