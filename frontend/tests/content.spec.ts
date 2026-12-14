import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

const admin = { email: process.env.E2E_ADMIN_EMAIL, password: process.env.E2E_ADMIN_PASSWORD };
const adminApi = "/api/admin/content/documents";

test("panel treści dodaje i edytuje dokument oraz udostępnia wycofany plik administratorowi", async ({ page, request, baseURL }) => {
  test.skip(!admin.email || !admin.password, "Wymagane konto administratora i testowa baza.");
  const headers = { Origin: new URL(baseURL!).origin };
  expect((await page.request.post("/api/auth/login", { headers, data: admin })).status()).toBe(200);
  const title = `Druk testowy ${randomUUID()}`;
  const filename = "załącznik.html";
  const contents = "<h1>Dokument testowy</h1>";
  let id: number | undefined;
  try {
    await page.goto("/admin/tresci");
    const form = page.getByRole("form", { name: "Nowy dokument" });
    await form.getByLabel("Kategoria").fill("Testy");
    await form.getByLabel("Nazwa dokumentu").fill(title);
    await form.getByLabel("Przeznaczenie").fill("Weryfikacja dokumentu");
    await form.getByLabel("Publikacja").selectOption("no");
    await form.getByLabel("Plik").setInputFiles({ name: filename, mimeType: "text/html", buffer: Buffer.from(contents) });
    const creating = page.waitForResponse(response => response.url().endsWith(adminApi) && response.request().method() === "POST");
    await form.getByRole("button", { name: "Dodaj", exact: true }).click();
    const created = await creating;
    expect(created.status()).toBe(201);
    id = (await created.json()).id;

    const row = page.getByRole("row").filter({ hasText: title });
    await expect(row.getByText("Wycofany")).toBeVisible();
    const adminDownload = await row.getByRole("link", { name: filename }).getAttribute("href");
    expect(adminDownload).toBe(`${adminApi}/${id}/download`);
    const file = await page.request.get(adminDownload!);
    expect(file.status()).toBe(200);
    expect(await file.text()).toBe(contents);
    expect(file.headers()["content-disposition"]).toMatch(/^attachment; filename\*=utf-8''za%C5%82%C4%85cznik\.html$/i);
    expect((await request.get(adminDownload!)).status()).toBe(401);
    const publicDownload = `/api/content/documents/${id}/download`;
    expect((await request.get(publicDownload)).status()).toBe(404);

    await row.getByRole("button", { name: "Edytuj" }).click();
    const edit = page.getByRole("form", { name: "Edytuj dokument" });
    await edit.getByLabel("Nazwa dokumentu").fill(`${title} po edycji`);
    await edit.getByLabel("Publikacja").selectOption("yes");
    const updating = page.waitForResponse(response => response.url().endsWith(`${adminApi}/${id}`) && response.request().method() === "PUT");
    await edit.getByRole("button", { name: "Zapisz", exact: true }).click();
    expect((await updating).status()).toBe(204);
    await expect(row.getByText(`${title} po edycji`)).toBeVisible();
    const publicFile = await request.get(`${publicDownload}?view=inline`);
    expect(publicFile.status()).toBe(200);
    expect(await publicFile.text()).toBe(contents);
    expect(publicFile.headers()["content-disposition"]).toMatch(/^inline;/);
    expect(publicFile.headers()["x-content-type-options"]).toBe("nosniff");
  } finally {
    if (id) await page.request.delete(`${adminApi}/${id}`, { headers, data: {} });
  }
});
