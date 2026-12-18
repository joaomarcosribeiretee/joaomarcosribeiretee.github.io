import { test, expect, NOW } from "./fixtures";

// Visual comparison: each part of the page is compared with a reference screenshot
// (e2e/visual.spec.js-snapshots/, one set per OS since fonts render differently).
// After an intended visual change: `npm run test:visual:update`, then review the new
// images in the diff before committing them.

const SHOT = { stylePath: "e2e/visual.css", animations: "disabled", maxDiffPixelRatio: 0.01 };
const SECTIONS = ["about", "skills", "projects", "experience", "contact"];

// fixed date (clock, level countdown, "last push"), every section mounted, every
// reveal played, images and fonts loaded
const open = async (page, { theme } = {}) => {
  await page.clock.setFixedTime(NOW);
  if (theme) await page.addInitScript((t) => localStorage.setItem("portfolio-theme", t), theme);
  await page.goto("/");
  await expect(page.locator("#contact")).toBeAttached();
  for (const id of SECTIONS) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
    await page.mouse.wheel(0, 400);
  }
  await page.locator(".footer").scrollIntoViewIfNeeded();
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.images].map((img) => {
        img.loading = "eager";
        return img.complete ? null : new Promise((r) => img.addEventListener("load", r, { once: true }) || setTimeout(r, 3000));
      })
    );
  });
  await page.evaluate(() => window.scrollTo(0, 0));
};

// the fixed header would sit over every section shot
const hideChrome = (page) =>
  page.addStyleTag({ content: ".header, .scroll-progress, .social-icons--rail { visibility: hidden !important; }" });

for (const theme of ["dark", "light"]) {
  test(`hero and header (${theme})`, async ({ page }) => {
    await open(page, { theme });
    await expect(page).toHaveScreenshot(`hero-${theme}.png`, SHOT);
  });
}

test("sections (dark)", async ({ page }) => {
  await open(page);
  await hideChrome(page);
  for (const id of SECTIONS) {
    await expect(page.locator(`#${id}`)).toHaveScreenshot(`section-${id}.png`, SHOT);
  }
  await expect(page.locator(".footer")).toHaveScreenshot("footer.png", SHOT);
});

test("sections (light)", async ({ page }) => {
  await open(page, { theme: "light" });
  await hideChrome(page);
  for (const id of ["projects", "experience"]) {
    await expect(page.locator(`#${id}`)).toHaveScreenshot(`section-${id}-light.png`, SHOT);
  }
});

test("project case", async ({ page }) => {
  await open(page);
  const card = page.locator('.project-card[data-project-id="rotas"]');
  await card.scrollIntoViewIfNeeded();
  await card.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator(".modal-stats")).toBeVisible();
  await expect(page).toHaveScreenshot("project-case.png", SHOT);
});

test("restricted-area 404", async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.goto("/rota-que-nao-existe");
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot("not-found.png", { ...SHOT, mask: [page.locator(".print")] });
});
