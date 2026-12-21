import { test, expect } from "@playwright/test";
test("mobile navigation and store pages reflow without horizontal scrolling", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "mobile widths");
  test.setTimeout(120000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Menu" });
  await menu.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await page.getByRole("button", { name: "Essentials only" }).click();
  for (const path of [
    "/",
    "/shop",
    "/cart",
    "/wishlist",
    "/category/men",
    "/product/oxford-cotton-shirt",
    "/checkout",
    "/faq",
    "/contact",
    "/size-guide",
  ]) {
    await page.goto(path);
    await expect(page.locator("main h1").first()).toBeVisible();
    for (const width of [320, 360, 375, 390, 412, 768, 1024]) {
      await page.setViewportSize({ width, height: 800 });
      await expect
        .poll(
          () =>
            page.evaluate(
              () => document.documentElement.scrollWidth - window.innerWidth,
            ),
          { message: path + " at " + width },
        )
        .toBeLessThanOrEqual(1);
    }
  }
});
test("keyboard shoppers can reach quick view and return to the product grid", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/shop");
  await page.getByRole("button", { name: "Essentials only" }).click();
  const card = page.locator("main article").first();
  await card.getByRole("link").first().focus();
  await page.keyboard.press("Tab");
  const quick = card.getByRole("button", { name: /^Quick view/ });
  await expect(quick).toBeFocused();
  await expect(quick).toHaveCSS("opacity", "1");
  await expect(quick).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(quick).toBeFocused();
});
test("production headers and unauthenticated webhook rejection", async ({
  request,
}) => {
  const response = await request.get("/");
  expect(response.headers()["content-security-policy"]).toContain(
    "frame-ancestors 'none'",
  );
  expect(response.headers()["x-content-type-options"]).toBe("nosniff");
  expect(
    (await request.post("/api/webhooks/stripe", { data: {} })).status(),
  ).toBe(400);
});
