import { test, expect } from "@playwright/test";

test("account navigation and validation work without sending email", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("banner").getByRole("link", { name: "Account" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole("button", { name: "Use a magic link" }).click();
  await page.getByRole("button", { name: "Send magic link" }).click();
  await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  await page.getByRole("button", { name: "Use a password" }).click();
  await page.getByText("Forgot password?").click();
  await expect(
    page.getByRole("button", { name: "Send reset link" }),
  ).toBeVisible();
  await page.getByText("Back to sign in").click();
  await page.getByRole("link", { name: "Create an account" }).click();
  await expect(page).toHaveURL(/\/register$/);
  await expect(
    page.getByRole("heading", { name: "Create an account" }),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "Email address", exact: true })
    .fill("test@example.org");
  await page
    .getByLabel("Password", { exact: true })
    .filter({ visible: true })
    .fill("short");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Use at least 8 characters.")).toBeVisible();
});

test("anonymous sessions cannot open account or admin pages", async ({
  page,
}) => {
  for (const path of ["/account", "/admin", "/reset-password"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
  }
});
