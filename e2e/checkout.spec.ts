import { expect, test } from "@playwright/test";
test("guest checkout validates address and prices the selected delivery", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto("/product/oxford-cotton-shirt");
  await page.getByRole("button", { name: "Buy now" }).click();
  await expect(page.getByText("Estimated total")).toBeVisible({
    timeout: 15000,
  });
  await page.getByRole("button", { name: "Continue to Stripe" }).click();
  await expect(
    page.getByText("Enter a six-digit Indian PIN code."),
  ).toBeVisible();
  await page.getByLabel("Coupon code").fill("flat200");
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await expect(page.getByText("₹2,299", { exact: true })).toBeVisible({
    timeout: 10000,
  });
  await page.getByLabel(/Express delivery/).check();
  await expect(page.getByText("₹2,498", { exact: true })).toBeVisible({
    timeout: 10000,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: test.info().outputPath("checkout.png"),
    fullPage: true,
    scale: "css",
  });
});
test("a return URL alone never proves payment", async ({ page }) => {
  await page.goto("/order/success?order=invalid");
  await expect(page.getByText("Order unavailable")).toBeVisible();
  const response = await page.request.post("/api/webhooks/stripe", {
    data: { id: "evt_fake" },
  });
  expect([400, 503]).toContain(response.status());
});
