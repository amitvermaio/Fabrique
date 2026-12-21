import { test, expect, type Page } from "@playwright/test";
import { providers } from "./providers";

async function login(page: Page, role: "admin" | "customer") {
  await page.goto("/login");
  await page
    .getByRole("textbox", { name: "Email address", exact: true })
    .fill(process.env["E2E_" + role + "_EMAIL"]!);
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env["E2E_" + role + "_PASSWORD"]!);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/account\/?$/, { timeout: 20000 });
}

async function card(page: Page) {
  await page.waitForURL(
    (url) =>
      url.origin === "https://checkout.stripe.com" &&
      url.pathname.includes("/cs_test_"),
    { timeout: 45000 },
  );
  const number = page
    .locator('input[autocomplete="cc-number"],#cardNumber')
    .first();
  const option = page.getByRole("button", { name: /^card$/i }).first();
  await expect(number.or(option).first()).toBeVisible({ timeout: 30000 });
  if (!(await number.isVisible())) await option.click();
  expect(new URL(page.url()).origin).toBe("https://checkout.stripe.com");
  await number.fill("4242424242424242");
  await page
    .locator('input[autocomplete="cc-exp"],#cardExpiry')
    .first()
    .fill("12" + String(new Date().getFullYear() + 4).slice(-2));
  await page
    .locator('input[autocomplete="cc-csc"],#cardCvc')
    .first()
    .fill("123");
  const name = page
    .locator('#billingName,input[autocomplete="cc-name"]')
    .first();
  if (await name.isVisible()) await name.fill("Demo Customer");
  const country = page.locator("#billingCountry");
  if (await country.isVisible()) await country.selectOption("IN");
  const postal = page.locator("#billingPostalCode");
  if (await postal.isVisible()) await postal.fill("110001");
  await page
    .locator('button[type="submit"]')
    .filter({ hasText: /pay/i })
    .last()
    .click();
}

const mode = process.env.E2E_STRIPE_MODE;
test("studio controls fit small screens and filters can be cleared", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile || mode !== "fixture", "Local mobile owner check");
  test.setTimeout(90000);
  await page.setViewportSize({ width: 320, height: 720 });
  await login(page, "admin");
  for (const path of [
    "/admin",
    "/admin/orders",
    "/admin/payments",
    "/admin/products",
    "/admin/returns?q=empty-test-filter",
  ]) {
    await page.goto(path);
    await expect(page.locator("main h1")).toBeVisible();
    if (path === "/admin/products")
      await page.getByText("Bulk CSV import").click();
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(320);
    if (path === "/admin/orders") {
      const date = page.locator("input[type=date]").first();
      expect((await date.boundingBox())?.width).toBeGreaterThan(160);
    }
  }
  await page.getByRole("link", { name: "Clear filters" }).click();
  await expect(page).toHaveURL(/\/admin\/returns$/);
});
test("customer purchase, fulfillment and full refund", async ({
  page,
  browser,
  baseURL,
}, info) => {
  test.skip(
    info.project.name !== "desktop" || !mode,
    "Use pnpm demo:test or pnpm demo:hosted",
  );
  test.setTimeout(210000);
  const fixture = mode === "fixture";
  expect(["fixture", "hosted"]).toContain(mode);
  expect(process.env.NEXT_PUBLIC_SUPABASE_URL).toBe("http://127.0.0.1:54321");
  const api = await providers(baseURL!, fixture);
  const owner = await browser.newPage({ baseURL });
  try {
    await login(page, "customer");
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/account$/);
    await page.goto("/shop");
    await page
      .getByRole("banner")
      .getByRole("button", { name: "Search", exact: true })
      .click();
    const search = page.getByRole("combobox", { name: "Search products" });
    await search.fill("Oxford");
    await expect(
      page.getByRole("option", { name: "Oxford Cotton Shirt" }),
    ).toBeVisible({ timeout: 15000 });
    await search.press("Enter");
    await page
      .getByRole("heading", { name: "Oxford Cotton Shirt" })
      .getByRole("link")
      .click();
    await page.getByRole("button", { name: "M", exact: true }).click();
    const stock = page
      .getByRole("status")
      .filter({ hasText: /in stock|Only \d+ left/ })
      .first();
    await expect(stock).toBeVisible();
    const before = Number((await stock.innerText()).match(/\d+/)?.[0]);
    expect(before).toBeGreaterThan(1);
    await page
      .getByRole("button", { name: "Add to cart", exact: true })
      .click();
    const drawer = page.getByRole("dialog");
    await expect(drawer.getByText(/M · Sky blue/)).toBeVisible({
      timeout: 15000,
    });
    await drawer.getByRole("link", { name: "Checkout", exact: true }).click();
    await expect(page.getByText("Estimated total")).toBeVisible({
      timeout: 20000,
    });
    for (const [name, value] of Object.entries({
      recipient: "Demo Customer",
      phone: "9876543210",
      line1: "12 Test Lane",
      city: "New Delhi",
      region: "Delhi",
      postal_code: "110001",
    }))
      await page.locator('#shipping input[name="' + name + '"]').fill(value);
    await page.getByRole("button", { name: "Continue to Stripe" }).click();
    if (fixture) {
      await page.waitForURL(api.checkout);
      await page.goto(await api.paid());
    } else await card(page);
    await page.waitForURL(baseURL + "/order/success?order=*", {
      timeout: 60000,
    });
    await expect(
      page.getByRole("heading", { name: "Thank you for your order" }),
    ).toBeVisible({ timeout: 60000 });
    const id = new URL(page.url()).searchParams.get("order")!;
    expect(id).toMatch(/^[a-f0-9-]{36}$/);
    await expect
      .poll(
        () => api.mail.filter((m) => m.includes("Order confirmed")).length,
        { timeout: 20000 },
      )
      .toBe(1);
    async function quantity() {
      await page.goto("/product/oxford-cotton-shirt");
      await page.getByRole("button", { name: "M", exact: true }).click();
      return stock;
    }
    await expect(await quantity()).toContainText(
      new RegExp("\\b" + (before - 1) + "\\b"),
      { timeout: 15000 },
    );
    await page.goto("/cart");
    await expect(page.getByText("Your cart is empty.")).toBeVisible({
      timeout: 15000,
    });
    await login(owner, "admin");
    await owner.goto("/admin/orders");
    await owner.getByLabel("Search orders").fill(id);
    await owner.getByRole("button", { name: "Apply", exact: true }).click();
    await owner
      .locator('a[href="/admin/orders/' + id + '"]')
      .first()
      .click();
    await expect(owner.getByText(id, { exact: true })).toBeVisible();
    await owner.getByRole("button", { name: "Start processing" }).click();
    await expect(
      owner.getByRole("button", { name: "Mark shipped" }),
    ).toBeVisible({ timeout: 15000 });
    const tracking = "DEMO-" + id.slice(0, 8);
    await owner.getByLabel("Tracking number").fill(tracking);
    await owner.getByRole("button", { name: "Save tracking" }).click();
    await expect(owner.getByText(tracking, { exact: true })).toBeVisible({
      timeout: 15000,
    });
    owner.once("dialog", (d) => d.accept());
    await owner.getByRole("button", { name: "Mark shipped" }).click();
    await expect(
      owner.getByText("Shipped", { exact: true }).first(),
    ).toBeVisible({ timeout: 20000 });
    await owner.getByRole("button", { name: "Refund", exact: true }).click();
    const dialog = owner.getByRole("dialog");
    await dialog.getByLabel("Restore all items on a full refund").check();
    await dialog.getByRole("button", { name: "Review refund" }).click();
    await dialog.getByRole("button", { name: "Confirm refund" }).click();
    await expect(dialog).toBeHidden({ timeout: 30000 });
    if (fixture) await api.refunded();
    await expect(async () => {
      await owner.reload();
      await expect(owner.getByText(/Refund · Succeeded/)).toBeVisible({
        timeout: 3000,
      });
    }).toPass({ timeout: 45000, intervals: [1500, 3000] });
    await expect(await quantity()).toContainText(
      new RegExp("\\b" + before + "\\b"),
      { timeout: 15000 },
    );
    expect(api.mail.filter((m) => m.includes("Refund confirmed"))).toHaveLength(
      1,
    );
    await page.goto("/order/" + id);
    await expect(
      page.getByRole("heading", { name: "Order refunded" }),
    ).toBeVisible();
  } finally {
    await owner.close();
    api.close();
  }
});

test("customer wishlist persists through sign-out while private pages stay locked", async ({
  page,
}, info) => {
  test.skip(
    mode !== "fixture" || info.project.name !== "desktop",
    "Local demo accounts only",
  );
  test.setTimeout(90000);
  await login(page, "customer");
  await page.goto("/wishlist");
  const favorite = page.getByRole("button", {
    name: "Save Oxford Cotton Shirt to wishlist",
  });
  await expect(
    page.getByText("Your wishlist is empty.").or(favorite).first(),
  ).toBeVisible({ timeout: 15000 });
  if (!(await favorite.count())) {
    await page.goto("/product/oxford-cotton-shirt");
    const save = page.getByRole("button", {
      name: "Save to wishlist",
      exact: true,
    });
    await save.click();
    await expect(save).toHaveAttribute("aria-pressed", "true", {
      timeout: 15000,
    });
  }
  await page.goto("/account");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/, { timeout: 15000 });
  await page.goto("/account/orders");
  await expect(page).toHaveURL(/\/login$/);
  await login(page, "customer");
  await page.goto("/wishlist");
  await expect(favorite).toHaveAttribute("aria-pressed", "true", {
    timeout: 15000,
  });
  await favorite.click();
  await expect(favorite).toHaveCount(0, { timeout: 15000 });
});
