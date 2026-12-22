import { test, expect } from "@playwright/test";
import { campaigns } from "../src/lib/campaigns";

test("campaign holds its space and supports manual navigation without motion", async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const hero = page.getByRole("region", { name: "Seasonal collections" });
  await expect(hero).toHaveAttribute("aria-roledescription", "carousel");
  await page.evaluate(() => document.fonts.ready);
  await expect(hero.locator("img")).toHaveCount(1);
  await expect(hero.locator("img")).toHaveAttribute("fetchpriority", "high");
  await expect(hero.getByLabel("Pause animation")).toBeHidden();
  const heading = hero.getByRole("heading");
  const buttons = hero.getByRole("button", { name: /^Show / });
  await expect(buttons).toHaveCount(4);
  const box = await hero.boundingBox();

  for (const [i, item] of campaigns.entries()) {
    await buttons.nth(i).click();
    await expect(heading).toHaveText(item.title);
    await expect(buttons.nth(i)).toHaveAttribute("aria-current", "true");
    const photo = hero.getByAltText(item.alt);
    await photo.evaluate((img: HTMLImageElement) => img.decode());
    if (i) await expect(photo).toHaveAttribute("loading", "lazy");
    expect((await hero.boundingBox())?.height).toBe(box?.height);
    await expect(
      hero.getByRole("button", { name: item.cta, exact: true }),
    ).toBeInViewport();
  }
  await buttons.last().focus();
  await page.keyboard.press("ArrowRight");
  await expect(heading).toHaveText(campaigns[0].title);
  await expect(hero.locator('[aria-live="polite"]')).toContainText("1 of 4");
  await page.keyboard.press("ArrowLeft");
  await expect(heading).toHaveText(campaigns[3].title);
  if (isMobile) {
    await hero.dispatchEvent("touchstart", {
      touches: [{ identifier: 1, clientX: 280, clientY: 360 }],
    });
    await hero.dispatchEvent("touchend", {
      changedTouches: [{ identifier: 1, clientX: 60, clientY: 365 }],
    });
  } else {
    await expect(hero.getByLabel("Next slide")).toHaveCount(0);
    await page.mouse.move(820, 320);
    await page.mouse.down();
    await page.mouse.move(540, 320, { steps: 6 });
    await page.mouse.up();
  }
  await expect(heading).toHaveText(campaigns[0].title);
  await expect(hero).toHaveAttribute("data-running", "false");
});

test("progress and autoplay share a six second clock with independent pauses", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  const hero = page.getByRole("region", { name: "Seasonal collections" });
  const progress = hero.locator("[aria-current=true] span span");
  await expect(hero).toHaveAttribute("data-running", "true");
  await expect(progress).toHaveCSS("animation-duration", "6s");
  await expect(hero.getByRole("heading")).toHaveText("Summer Linen", {
    timeout: 11000,
  });
  if (!isMobile) {
    await hero.hover();
    await expect(progress).toHaveCSS("animation-play-state", "paused");
    await page.mouse.move(0, 0);
    await expect(progress).toHaveCSS("animation-play-state", "running");
  }
  await hero.getByLabel("Pause animation").click();
  await page.mouse.move(0, 0);
  await expect(progress).toHaveCSS("animation-play-state", "paused");
  await hero.getByLabel("Play animation").click();
  await page.mouse.move(0, 0);
  await expect(progress).toHaveCSS("animation-play-state", "running");
  await page.keyboard.press("Shift+Tab");
  await expect(progress).toHaveCSS("animation-play-state", "paused");
  await page.locator("main").focus();
  await expect(progress).toHaveCSS("animation-play-state", "running");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(progress).toHaveCSS("animation-name", "none");
  await expect(hero).toHaveAttribute("data-running", "false");
});

test("home overlays the campaign and restores navigation on upward scroll", async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const header = page.getByRole("banner");
  await expect(header).toHaveAttribute("data-home", "true");
  expect(
    (await page.locator("[aria-roledescription=carousel]").boundingBox())?.y,
  ).toBe(0);
  await header.getByRole("button", { name: "Dismiss announcement" }).click();
  await page.mouse.move(1, 300);
  await page.evaluate(() => scrollTo(0, 520));
  await expect(header).toHaveAttribute("data-scroll", "away");
  await page.evaluate(() => scrollTo(0, 310));
  await expect(header).toHaveAttribute("data-scroll", "solid");
  const trigger = header.getByRole("button", {
    name: isMobile ? "Menu" : "Shop",
    exact: true,
  });
  await trigger.click();
  await expect(
    page.getByRole("dialog").getByRole("link", { name: "Kids" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await page.goto("/shop");
  await expect(header).toHaveAttribute("data-home", "false");
});
