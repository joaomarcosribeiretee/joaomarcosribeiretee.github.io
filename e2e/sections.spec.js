import { test, expect, QUALITY, GITHUB } from "./fixtures";

// Section by section: projects, skills, experience, contact and the footer.

test("project filters show the matching projects", async ({ page }) => {
  await page.goto("/");
  await page.locator("#projects").scrollIntoViewIfNeeded();
  const filters = page.locator(".project-filters .segmented-option");
  await expect(filters).toHaveCount(4);
  for (let i = 0; i < 4; i += 1) {
    const filter = filters.nth(i);
    await filter.click();
    await expect(filter).toHaveAttribute("aria-pressed", "true");
    const count = Number(await filter.locator(".segmented-count").textContent());
    // up to 6 cards show before "show all"
    await expect(page.locator(".project-card")).toHaveCount(Math.min(count, 6));
  }
});

test("project modal: details, next project, Escape returns focus", async ({ page }) => {
  await page.goto("/");
  const card = page.locator('.project-card[data-project-id="rotas"]');
  await card.scrollIntoViewIfNeeded();
  await card.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".modal-stats li").first()).toBeVisible();
  const title = await dialog.locator("#project-modal-title").textContent();

  await dialog.locator(".modal-next").click();
  await expect(dialog.locator("#project-modal-title")).not.toHaveText(title);

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.locator(".project-card:focus")).toHaveCount(1);
});

test("skills list every area with its count", async ({ page }) => {
  await page.goto("/");
  await page.locator("#skills").scrollIntoViewIfNeeded();
  const rows = page.locator(".skill-row");
  expect(await rows.count()).toBeGreaterThanOrEqual(4);
  for (const row of await rows.all()) {
    await expect(row.locator(".skill-row-count")).toHaveText(/\d+/);
  }
});

test("experience details expand and collapse", async ({ page }) => {
  await page.goto("/");
  const more = page.locator(".timeline-more").first();
  await more.scrollIntoViewIfNeeded();
  await expect(more).toHaveAttribute("aria-expanded", "false");
  await more.click();
  await expect(more).toHaveAttribute("aria-expanded", "true");
  const panel = page.locator(`[id="${await more.getAttribute("aria-controls")}"]`);
  await expect(panel).toBeVisible();
  await more.click();
  await expect(more).toHaveAttribute("aria-expanded", "false");
});

test("GitHub activity shows the year map, streaks and last push", async ({ page }) => {
  await page.goto("/");
  const block = page.locator(".gh");
  await block.scrollIntoViewIfNeeded();
  await expect(block).toBeVisible();
  await expect(block.locator(".gh-grid .gh-cell")).toHaveCount(GITHUB.counts.length);
  await expect(block.locator(".gh-total strong")).toHaveText(String(GITHUB.total));
  await expect(block.locator(".gh-fact").first()).toContainText("3 dias");
  await expect(block.locator(".gh-push")).toContainText("portfolio");
  await expect(block.getByRole("link", { name: /GitHub/ })).toHaveAttribute("href", GITHUB.url);
});

test("contact form checks required fields and sends nothing", async ({ page }) => {
  const sent = [];
  page.on("request", (req) => req.url().includes("emailjs") && sent.push(req.url()));
  await page.goto("/");
  const form = page.locator(".contact-form");
  await form.scrollIntoViewIfNeeded();

  await form.getByRole("button", { name: /Enviar/ }).click();
  for (const field of ["name", "email", "message"]) {
    await expect(page.locator(`#contact-${field}`)).toHaveAttribute("aria-invalid", "true");
  }
  await expect(page.locator("#contact-name")).toBeFocused();

  await page.locator("#contact-name").fill("Teste");
  await page.locator("#contact-email").fill("isso-nao-e-email");
  await page.locator("#contact-message").fill("Mensagem de teste");
  await form.getByRole("button", { name: /Enviar/ }).click();
  await expect(page.locator("#contact-email")).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#contact-name")).not.toHaveAttribute("aria-invalid", "true");

  expect(sent).toEqual([]);
});

test("footer seal shows the deploy's tests and Lighthouse scores", async ({ page }) => {
  await page.goto("/");
  const seal = page.locator(".seal");
  await seal.scrollIntoViewIfNeeded();
  const { passed, total } = QUALITY.tests;
  await expect(seal).toContainText(`${passed}/${total} testes e2e`);
  await expect(seal.locator(".seal-score")).toHaveCount(5);
  await expect(seal).toContainText("Celular");
  await expect(seal.locator(".seal-score").first()).toContainText(String(QUALITY.lighthouse.performance));
  await expect(seal).toContainText(/carregou em \d+,\d s/);
});
