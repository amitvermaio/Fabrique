import { test, expect } from "@playwright/test";
test("account pages, invoice and return media stay private", async ({
  request,
}) => {
  const id = "ac112233-2222-4333-8444-555555555555";
  for (const path of [
    "orders",
    "addresses",
    "wishlist",
    "reviews",
    "notifications",
    "orders/" + id,
    "orders/" + id + "/invoice",
  ]) {
    const result = await request.get("/account/" + path, { maxRedirects: 0 });
    expect(result.headers().location).toMatch(/\/login$/);
  }
  expect((await request.get("/api/returns/" + id + "/0")).status()).toBe(404);
  expect((await request.post("/api/notifications/send")).status()).toBe(401);
});
