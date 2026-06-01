import { expect, test } from "@playwright/test";

const UNIQUE = `Torre de Teste ${Date.now()}`;
const CONTENT = `${UNIQUE} foi construída em 1889 e tem exatamente 330 metros de altura.`;

test("fluxo RAG: adicionar documento, perguntar e receber resposta com fonte", async ({
  page,
}) => {
  await page.goto("/");

  const addButton = page.getByRole("button", { name: "Adicionar" });
  await expect(addButton).toBeVisible();
  await addButton.click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  await dialog.getByPlaceholder("Ex.: Notas da reunião").fill(UNIQUE);
  await dialog.getByPlaceholder("Cole o texto aqui…").fill(CONTENT);
  await dialog.getByRole("button", { name: "Adicionar" }).click();

  const item = page.getByRole("listitem").filter({ hasText: UNIQUE });
  await expect(item.getByText("Pronto")).toBeVisible({ timeout: 40000 });

  await page
    .getByPlaceholder("Pergunte algo sobre seus documentos…")
    .fill("Qual a altura da torre?");
  await page.getByRole("button", { name: "Enviar" }).click();

  await expect(page.getByText("330").first()).toBeVisible({ timeout: 40000 });
  await expect(page.getByText(/\d+ fonte/i).first()).toBeVisible();
});
