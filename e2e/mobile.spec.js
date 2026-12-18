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
