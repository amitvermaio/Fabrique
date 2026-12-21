import { test, expect } from "@playwright/test";
test("wishlist to cart, promo, shipping, save and restore", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.goto("/product/oxford-cotton-shirt");
  const heart = page.getByRole("button", {
    name: "Save to wishlist",
    exact: true,
  });
  await heart.click();
  await expect(heart).toHaveAttribute("aria-pressed", "true", {
    timeout: 15000,
  });
  await page.goto("/wishlist");
  await page
    .getByLabel("Size and colour for Oxford Cotton Shirt")
    .selectOption({ label: "M · Sky blue" });
  await page.getByRole("button", { name: "Move to cart" }).click();
  await expect(page.getByText("Your wishlist is empty.")).toBeVisible({
    timeout: 10000,
  });
  await page.getByRole("link", { name: "View cart" }).click();
  const summary = page.getByRole("region", { name: "Order summary" });
  await expect(summary.getByText(/qualify/)).toBeVisible({ timeout: 10000 });
  await page.getByLabel("Coupon code").fill("NOTREAL");
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await expect(
    page.getByText("Coupon not found.", { exact: true }).first(),
  ).toBeVisible({ timeout: 10000 });
  await expect(
    summary.getByText("₹2,499", { exact: true }).first(),
  ).toBeVisible();
  await page.getByLabel("Coupon code").fill("fabrique20");
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await expect(summary.getByText("FABRIQUE20")).toBeVisible({ timeout: 10000 });
  await expect(summary.getByText("₹1,999.20")).toBeVisible();
  await page.getByLabel(/Express delivery/).check();
  await expect(page.getByLabel(/Express delivery/)).toBeChecked();
  await expect(summary.getByText("₹2,198.20")).toBeVisible({ timeout: 10000 });
  await page.getByRole("button", { name: "Remove coupon" }).click();
  await expect(summary.getByText("₹2,698")).toBeVisible({ timeout: 10000 });
  await page.getByRole("button", { name: "Save for later" }).click();
  await expect(page.getByText("Your cart is empty.")).toBeVisible({
    timeout: 10000,
  });
  await page.reload();
  await page.getByRole("button", { name: "Move to cart" }).click();
  await expect(page.getByText("M · Sky blue")).toBeVisible({ timeout: 10000 });
  await expect(summary.getByText("₹2,698")).toBeVisible();
  await page.screenshot({
    path: test.info().outputPath("bag.png"),
    scale: "css",
    fullPage: true,
  });
});
test("pricing admin requires login", async ({ page }) => {
  await page.goto("/admin/settings");
  await expect(page).toHaveURL(/\/login$/);
});
