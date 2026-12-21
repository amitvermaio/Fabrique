import { test, expect } from "@playwright/test";
test("owner views, CSV and print require a session", async ({ request }) => {
  const order = "/orders/ac112233-2222-4333-8444-555555555555";
  expect(
    (await request.post("/admin/products/media", { maxRedirects: 0 })).headers()
      .location,
  ).toMatch(/\/login$/);
  for (const path of [
    "",
    "/payments",
    "/payments/export",
    "/messages",
    "/products",
    "/products/new",
    "/products/export",
    "/inventory",
    "/customers",
    "/customers/" + order.split("/")[2],
    "/returns",
    "/reviews",
    "/reviews/" + order.split("/")[2] + "/photo",
    "/coupons",
    "/shipping",
    "/orders",
    "/orders/export",
    order,
    order + "/print?doc=packing",
    order + "/print?doc=invoice",
    "/audit",
    "/settings",
  ]) {
    const response = await request.get("/admin" + path, { maxRedirects: 0 });
    expect(response.headers().location).toMatch(/\/login$/);
  }
});
