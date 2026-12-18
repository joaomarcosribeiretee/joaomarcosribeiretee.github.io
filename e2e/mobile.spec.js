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

test("the skills web names the skill on a tapped knot", async ({ page }) => {
  await page.goto("/");
  await page.locator(".touch-web").scrollIntoViewIfNeeded();
  await expect(page.locator(".touch-web-node")).toHaveCount(22);
  const knot = await page.locator(".touch-web-node.is-primary").first().boundingBox();
  await page.touchscreen.tap(knot.x + knot.width / 2, knot.y + knot.height / 2);
  const label = page.locator(".touch-web-label");
  await expect(label).toHaveClass(/is-shown/);
  await expect(label).not.toBeEmpty();
  await expect(page.getByRole("button", { name: "Som da teia" })).toHaveAttribute("aria-pressed", "false");
});

// a finger dragged sideways across the stage (Playwright has no touch-move helper)
const swipeAcross = async (page, box) => {
  const cdp = await page.context().newCDPSession(page);
  const y = box.y + box.height * 0.45;
  const touch = (type, x) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  await touch("touchStart", box.x + 8);
  for (let x = box.x + 8; x < box.x + box.width - 8; x += 12) await touch("touchMove", x);
  await touch("touchEnd");
};

test.describe("with motion", () => {
  test("a sideways swipe strums the web's threads", async ({ page }) => {
    await page.goto("/");
    const stage = page.locator(".touch-web-stage");
    await stage.scrollIntoViewIfNeeded();
    await expect(page.locator(".touch-web-node")).toHaveCount(22);
    const before = await page.evaluate(() => scrollY);
    await swipeAcross(page, await stage.boundingBox());
    // plucked threads light up and bend while they ring, then settle straight
    await expect(page.locator(".touch-web-thread.is-lit").first()).toBeAttached();
    await expect(page.locator(".touch-web-thread.is-lit")).toHaveCount(0, { timeout: 5_000 });
    expect(await page.evaluate(() => [...document.querySelectorAll(".touch-web-thread")].some((p) => p.getAttribute("d").includes("Q")))).toBe(false);
    expect(await page.evaluate(() => scrollY)).toBe(before);
  });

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
