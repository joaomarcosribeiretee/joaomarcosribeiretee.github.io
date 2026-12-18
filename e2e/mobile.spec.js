import { test, expect } from "./fixtures";

// Phone-sized checks (the "mobile" project in playwright.config.js).

test("menu opens, navigates and closes", async ({ page }) => {
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Abrir menu" });
  await toggle.click();
  const menu = page.locator("#site-menu");
  await expect(menu).toBeVisible();
  await expect(page.getByRole("button", { name: "Fechar menu" })).toHaveAttribute("aria-expanded", "true");

  await menu.getByRole("button", { name: "Projetos" }).click();
  await expect(menu).toBeHidden();
  await expect(page.locator("#projects")).toBeInViewport();
});

test("no horizontal scroll on a phone", async ({ page }) => {
  await page.goto("/");
  for (const id of ["about", "skills", "projects", "experience", "contact"]) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("no mouse trail on touch screens", async ({ page }) => {
  await page.goto("/");
  await page.waitForTimeout(800);
  await expect(page.locator("canvas.cursor-comet")).toHaveCount(0);
});

test("the menu opens the shortcuts palette", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await page.locator("#site-menu").getByRole("button", { name: "Buscar e atalhos" }).click();
  await expect(page.locator("#site-menu")).toBeHidden();
  await expect(page.locator("[cmdk-input]")).toBeVisible();
});

test.describe("with motion", () => {
  test.use({ reducedMotion: "no-preference" });

  test("a tap leaves a spark that clears itself", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".starfield")).toBeAttached({ timeout: 10_000 });
    await page.touchscreen.tap(200, 700);
    await expect(page.locator(".touch-spark")).toHaveCount(1);
    await expect(page.locator(".touch-spark")).toHaveCount(0);
  });

  test("the card resting mid-screen plays its preview", async ({ page }) => {
    await page.goto("/");
    const card = page.locator('.project-card[data-project-id="nublar"]');
    await card.waitFor();
    await card.evaluate((el) => {
      const r = el.getBoundingClientRect();
      window.scrollBy({ top: r.top + r.height / 2 - innerHeight / 2, behavior: "instant" });
    });
    await expect(card.locator("video.is-playing")).toBeAttached({ timeout: 10_000 });
    await expect(page.locator("video.is-playing")).toHaveCount(1);
    // scrolling again stops it
    await page.evaluate(() => window.scrollBy({ top: 200, behavior: "instant" }));
    await expect(page.locator("video.is-playing")).toHaveCount(0);
  });
});
