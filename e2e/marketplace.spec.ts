import { test, expect } from "@playwright/test";
test("comparison is limited to four pieces and can be edited", async ({
  page,
}) => {
  await page.goto("/shop");
  await page.getByRole("button", { name: "Essentials only" }).click();
  const options = page.getByRole("button", { name: /^Compare / });
  for (let i = 0; i < 5; i++) await options.nth(i).click();
  await expect(options.nth(4)).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("link", { name: "Compare (4)" }).first().click();
  await expect(page.getByRole("button", { name: /^Remove / })).toHaveCount(4);
  await page
    .getByRole("button", { name: /^Remove / })
    .first()
    .click();
  await expect(page.getByRole("button", { name: /^Remove / })).toHaveCount(3);
});
test("history is optional and can be cleared", async ({ page }) => {
  await page.goto("/product/oxford-cotton-shirt");
  await page.getByRole("button", { name: "Allow history" }).click();
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem("fabrique-recent-products")),
    )
    .toBeTruthy();
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Recently viewed" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Recommended for you" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Cookie settings" }).click();
  await page.getByRole("button", { name: "Essentials only" }).click();
  await expect(
    page.getByRole("heading", { name: "Recently viewed" }),
  ).toHaveCount(0);
});
test("indexable documents, help pages and error recovery", async ({
  request,
}) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/product/oxford-cotton-shirt");
  expect(sitemap).not.toContain("/admin");
  expect(await (await request.get("/robots.txt")).text()).toContain(
    "Disallow: /admin",
  );
  for (const slug of [
    "contact",
    "faq",
    "privacy",
    "terms",
    "shipping",
    "returns",
    "size-guide",
  ]) {
    const response = await request.get("/" + slug);
    expect(response.ok()).toBeTruthy();
    expect(await response.text()).toContain('rel="canonical"');
  }
  expect((await request.get("/unknown-page-for-test")).status()).toBe(404);
});
