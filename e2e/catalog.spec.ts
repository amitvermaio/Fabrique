import { test, expect } from "@playwright/test";
test("filters, sorting, pagination and editorial routes", async ({ page }) => {
  await page.goto("/shop");
  await page
    .getByRole("navigation", { name: "Pagination" })
    .getByText("2", { exact: true })
    .click();
  await expect(page).toHaveURL(/page=2/);
  await page.getByRole("button", { name: "Filters" }).click();
  await page.getByRole("button", { name: "Availability" }).click();
  await page.getByRole("checkbox", { name: "In stock only" }).check();
  await page.getByRole("button", { name: /Show \d+ results?/ }).click();
  await expect(page).toHaveURL(/stock=1/);
  await expect(page).not.toHaveURL(/page=2/);
  await page.getByLabel("Sort by").selectOption("price-low");
  await expect(page).toHaveURL(/sort=price-low/);
  await page.getByText("Clear all").click();
  await expect(page).toHaveURL(/shop$/);
  for (const route of ["/category/men", "/collections/coastal"]) {
    await page.goto(route);
    await expect(
      page.getByRole("heading", { name: "Oxford Cotton Shirt" }),
    ).toBeVisible();
  }
});
test("typo search, history and recovery", async ({ page }) => {
  await page.goto("/shop");
  const search = page
    .getByRole("banner")
    .getByRole("button", { name: "Search", exact: true });
  await search.click();
  await page.getByRole("combobox", { name: "Search products" }).fill("oxfrd");
  await expect(
    page.getByRole("option", { name: "Oxford Cotton Shirt" }),
  ).toBeVisible({ timeout: 10000 });
  await page.getByRole("combobox", { name: "Search products" }).press("Enter");
  await expect(
    page.getByRole("heading", { name: "Oxford Cotton Shirt" }),
  ).toBeVisible();
  await search.click();
  await expect(page.getByRole("dialog").getByText("oxfrd")).toBeVisible();
  await page.goto("/search?q=zzzzzzzzzzz");
  await expect(page.getByText("No matching pieces")).toBeVisible();
});
test("inspect a product and buy the selected size", async ({ page }) => {
  await page.goto("/product/oxford-cotton-shirt");
  await expect(page.getByText(/collar holds its shape/)).toBeVisible({
    timeout: 15000,
  });
  await page.getByLabel("Sort reviews").selectOption("helpful");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: test.info().outputPath("detail.png"),
    scale: "css",
  });
  const photo = await page.request.get(
    "/api/product-image/oxford-cotton-shirt",
  );
  expect(photo.headers()["content-type"]).toBe("image/webp");
  await page.getByLabel("Zoom image").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "M", exact: true }).click();
  await page.getByLabel("Delivery estimate").fill("110001");
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await expect(page.getByText(/business days/)).toBeVisible();
  await page.getByRole("button", { name: "Add to cart" }).click();
  await expect(page.getByRole("dialog").getByText(/M · Sky blue/)).toBeVisible({
    timeout: 10000,
  });
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Buy now" }).click();
  await expect(page.getByText("Estimated total")).toBeVisible({
    timeout: 15000,
  });
  await expect(page.getByText(/M · Qty 1/)).toBeVisible();
});

test("department types, live price count and remembered view", async ({
  page,
  isMobile,
}) => {
  await page.goto("/category/men");
  const types = page.getByRole("navigation", { name: "Browse product types" });
  await expect(types.getByText("Women")).toHaveCount(0);
  await types.getByRole("link", { name: "Shirts", exact: true }).click();
  await expect(page.locator("main article")).toHaveCount(2);
  const view = page.getByRole("button", {
    name: isMobile ? "1 column" : "3 columns",
    exact: true,
  });
  await view.click();
  await expect(view).toHaveAttribute("aria-pressed", "true");
  const filters = page.getByRole("button", { name: /Filters/ });
  await filters.click();
  const panel = page.getByRole("dialog");
  await panel.getByRole("button", { name: "Price", exact: true }).click();
  await panel.getByLabel("Minimum price").fill("2600");
  await panel.getByLabel("Maximum price").fill("3100");
  await panel
    .getByRole("button", { name: "Show 1 result", exact: true })
    .click();
  await expect(page).toHaveURL(/min=2600&max=3100/);
  await expect(page.locator("main article")).toHaveCount(1);
  await page.reload();
  await expect(view).toHaveAttribute("aria-pressed", "true");
  await filters.click();
  await page.keyboard.press("Escape");
  await expect(filters).toBeFocused();
});
