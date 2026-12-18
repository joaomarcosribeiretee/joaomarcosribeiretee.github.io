import { test, expect, NOW } from "./fixtures";

// Visual comparison on a phone (see visual.spec.js for how the references work).

const SHOT = { stylePath: "e2e/visual.css", animations: "disabled", maxDiffPixelRatio: 0.01 };

const open = async (page) => {
  await page.clock.setFixedTime(NOW);
  await page.goto("/");
  await expect(page.locator("#contact")).toBeAttached();
  for (const id of ["about", "skills", "projects", "experience", "contact"]) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
  }
  await page.evaluate(async () => {
    await document.fonts.ready;
    document.querySelectorAll("img").forEach((img) => (img.loading = "eager"));
  });
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => window.scrollTo(0, 0));
};

test("phone: hero and menu", async ({ page }) => {
  await open(page);
  await expect(page).toHaveScreenshot("phone-hero.png", SHOT);
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await expect(page.locator("#site-menu")).toBeVisible();
  await expect(page).toHaveScreenshot("phone-menu.png", SHOT);
});

test("phone: sections", async ({ page }) => {
  await open(page);
  await page.addStyleTag({ content: ".header, .scroll-progress { visibility: hidden !important; }" });
  for (const id of ["about", "projects", "experience"]) {
    await expect(page.locator(`#${id}`)).toHaveScreenshot(`phone-${id}.png`, SHOT);
  }
});
