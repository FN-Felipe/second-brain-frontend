import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

const STUB_DOCS = {
  documents: [
    { id: "doc-1", title: "Torre Eiffel", status: "ready" },
    { id: "doc-2", title: "Notas da reunião", status: "processing" },
  ],
};

function sse(chunks: Record<string, unknown>[]): string {
  const lines = chunks.map((c) => `data: ${JSON.stringify(c)}\n\n`);
  lines.push("data: [DONE]\n\n");
  return lines.join("");
}

async function stubBackend(page: Page) {
  await page.route("**/api/session", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: "{}" }),
  );

  await page.route("**/api/documents", (route) => {
    if (route.request().method() === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(STUB_DOCS),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ id: "doc-new", title: "Novo", status: "processing" }),
    });
  });

  await page.route("**/api/chat", (route) => {
    const body = sse([
      {
        type: "start",
        messageId: "assistant-1",
        messageMetadata: {
          sources: [{ title: "Torre Eiffel", similarity: 0.91 }],
        },
      },
      { type: "text-start", id: "t1" },
      {
        type: "text-delta",
        id: "t1",
        delta: "A Torre Eiffel tem 330 metros de altura.",
      },
      { type: "text-end", id: "t1" },
      { type: "finish" },
    ]);
    return route.fulfill({
      status: 200,
      headers: { "content-type": "text/event-stream", "x-vercel-ai-ui-message-stream": "v1" },
      body,
    });
  });
}

async function scan(page: Page, include?: string) {
  let builder = new AxeBuilder({ page }).withTags(WCAG_TAGS);
  if (include) builder = builder.include(include);
  return builder.analyze();
}

function blocking(results: Awaited<ReturnType<typeof scan>>) {
  return results.violations.filter(
    (v) => v.impact === "critical" || v.impact === "serious",
  );
}

function report(violations: ReturnType<typeof blocking>): string {
  return violations
    .map(
      (v) =>
        `${v.id} (${v.impact}): ${v.help} — ${v.nodes
          .map((n) => n.target.join(" "))
          .join(", ")}`,
    )
    .join("\n");
}

test.describe("acessibilidade (axe-core)", () => {
  test.beforeEach(async ({ page }) => {
    await stubBackend(page);
  });

  test("carregamento inicial sem violações críticas/sérias", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Second Brain" })).toBeVisible();

    const violations = blocking(await scan(page));
    expect(violations, report(violations)).toEqual([]);
  });

  test("conversa com mensagem renderizada", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Second Brain" })).toBeVisible();

    await page
      .getByPlaceholder("Pergunte algo sobre seus documentos…")
      .fill("Qual a altura da torre?");
    await page.getByRole("button", { name: "Enviar" }).click();

    await expect(page.getByText("330").first()).toBeVisible();
    await expect(
      page.getByRole("article", { name: /Assistente/ }),
    ).toBeVisible();

    const violations = blocking(await scan(page));
    expect(violations, report(violations)).toEqual([]);
  });

  test("diálogo Adicionar documento aberto", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Adicionar documento" }).click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    const violations = blocking(await scan(page));
    expect(violations, report(violations)).toEqual([]);
  });

  test("painel lateral aberto no mobile", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    await page.getByRole("button", { name: "Abrir documentos" }).click();

    const sidebar = page.getByRole("complementary", { name: "Documentos" });
    await expect(sidebar).toBeVisible();

    const violations = blocking(await scan(page));
    expect(violations, report(violations)).toEqual([]);
  });
});

test.describe("navegação por teclado", () => {
  test.beforeEach(async ({ page }) => {
    await stubBackend(page);
  });

  test("skip link é o primeiro Tab e move foco para o conteúdo principal", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Second Brain" })).toBeVisible();

    await page.keyboard.press("Tab");

    const skipLink = page.getByRole("link", {
      name: "Pular para o conteúdo principal",
    });
    await expect(skipLink).toBeFocused();

    await page.keyboard.press("Enter");

    const focusedId = await page.evaluate(() => document.activeElement?.id);
    expect(focusedId).toBe("main-content");
  });

  test("abrir diálogo move foco para dentro, Esc fecha e restaura foco ao gatilho", async ({
    page,
  }) => {
    await page.goto("/");

    const trigger = page.getByRole("button", { name: "Adicionar documento" });
    await trigger.click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    const titleInput = page.getByLabel("Título");
    await expect(titleInput).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("foco fica preso dentro do diálogo (focus trap)", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Adicionar documento" }).click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    for (let i = 0; i < 12; i += 1) {
      await page.keyboard.press("Tab");
      const inside = await dialog.evaluate((el) =>
        el.contains(document.activeElement),
      );
      expect(inside).toBe(true);
    }

    for (let i = 0; i < 12; i += 1) {
      await page.keyboard.press("Shift+Tab");
      const inside = await dialog.evaluate((el) =>
        el.contains(document.activeElement),
      );
      expect(inside).toBe(true);
    }
  });

  test("hamburger alterna aria-expanded", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const hamburger = page.getByRole("button", { name: "Abrir documentos" });
    await expect(hamburger).toHaveAttribute("aria-expanded", "false");

    await hamburger.click();
    await expect(
      page.getByRole("complementary", { name: "Documentos" }),
    ).toBeVisible();

    const closeButton = page.getByRole("button", {
      name: "Fechar painel de documentos",
    });
    await closeButton.click();

    await expect(hamburger).toHaveAttribute("aria-expanded", "false");
  });
});
