import { test, expect } from "./fixtures";

// The page as a whole: loading, navigation, preferences, shortcuts and special modes.

test("home loads without errors", async ({ page, errors }) => {
  await page.goto("/");
  await expect(page.locator(".home-title")).toBeVisible();
  await expect(page).toHaveTitle(/João Marcos/);
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  // give the lazy chunks (3D hero, ambient layers) time to load and start
  await page.waitForTimeout(1500);
  expect(errors).toEqual([]);
});

test("header links reach every section", async ({ page }) => {
  await page.goto("/");
  const nav = page.locator(".nav-desktop");
  for (const [label, id] of [
    ["Sobre", "about"],
    ["Habilidades", "skills"],
    ["Projetos", "projects"],
    ["Experiência", "experience"],
    ["Contato", "contact"],
  ]) {
    await nav.getByRole("button", { name: label }).click();
    await expect(page.locator(`#${id}`)).toBeInViewport();
  }
});

test("language switch applies and persists", async ({ page }) => {
  await page.goto("/");
  await page.locator(".lang-option", { hasText: "EN" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator(".nav-desktop")).toContainText("Projects");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator(".lang-option", { hasText: "EN" })).toHaveAttribute("aria-pressed", "true");
});

test("theme switch applies and persists", async ({ page }) => {
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Mudar para o tema claro" }).click();
  await expect(html).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "light");
  await expect(page.getByRole("button", { name: "Mudar para o tema escuro" })).toBeVisible();
});

test("theme switch works from the keyboard", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Mudar para o tema claro" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("Ctrl+K opens the command palette and Escape closes it", async ({ page }) => {
  await page.goto("/");
  await page.locator(".home-title").waitFor();
  await page.keyboard.press("Control+k");
  const input = page.locator("[cmdk-input]");
  await expect(input).toBeVisible();
  await expect(input).toBeFocused();
  await input.fill("proj");
  await expect(page.locator("[cmdk-item]").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(input).toBeHidden();
});

test("recruiter link opens the brief and turns the effects off", async ({ page }) => {
  await page.goto("/?recrutador");
  await expect(page.locator("#recruiter")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-recruiter", "true");
  await page.waitForTimeout(800);
  await expect(page.locator("canvas.stardust, canvas.cursor-comet")).toHaveCount(0);
});

test("ambient star dust sits behind the page", async ({ page }) => {
  await page.goto("/");
  const dust = page.locator("canvas.stardust");
  await expect(dust).toHaveCount(1);
  await expect(dust).toHaveCSS("z-index", "-1");
  await expect(dust).toHaveCSS("pointer-events", "none");
});

test("unknown addresses get the 404 page", async ({ page }) => {
  const res = await page.goto("/essa-pagina-nao-existe");
  expect(res.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator(".kicker")).toContainText("404");
  await page.getByRole("link", { name: /Voltar/ }).click();
  await expect(page.locator(".home-title")).toBeVisible();
});

test("images have alt text and buttons have names", async ({ page }) => {
  await page.goto("/");
  // scroll through so lazy sections mount
  for (const id of ["about", "skills", "projects", "experience", "contact"]) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
  }
  const problems = await page.evaluate(() => {
    const out = [];
    document.querySelectorAll("img:not([alt])").forEach((img) => out.push(`img without alt: ${img.src}`));
    document.querySelectorAll("button, a[href]").forEach((el) => {
      if (el.closest("[aria-hidden='true'], [hidden]")) return;
      const name =
        el.getAttribute("aria-label") ||
        (el.getAttribute("aria-labelledby") &&
          document.getElementById(el.getAttribute("aria-labelledby"))?.textContent) ||
        el.textContent ||
        el.getAttribute("title") ||
        el.querySelector("img[alt]")?.alt;
      if (!name?.trim()) out.push(`${el.tagName.toLowerCase()} without a name: ${el.outerHTML.slice(0, 80)}`);
    });
    return out;
  });
  expect(problems).toEqual([]);
});
