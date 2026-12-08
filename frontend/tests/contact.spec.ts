import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

const admin = { email: process.env.E2E_ADMIN_EMAIL, password: process.env.E2E_ADMIN_PASSWORD };

test("kontakt przyjmuje do 5000 znaków Unicode, a administrator obsługuje wiadomość", async ({ page, request, baseURL }) => {
  test.skip(!admin.email || !admin.password, "Wymagane konto administratora i testowa baza.");
  const origin = new URL(baseURL!).origin;
  const headers = { Origin: origin };
  const contact = {
    name: "Test kontaktu", email: "tester@example.test", subject: `Wiadomość ${randomUUID()}`,
    message: "🙂".repeat(5000),
  };
  const tooLong = await request.post("/api/contact", { headers, data: { ...contact, message: contact.message + "🙂" } });
  expect(tooLong.status()).toBe(400);
  expect((await tooLong.json()).fields.message).toBeTruthy();

  await page.goto("/kontakt");
  await page.getByLabel("Imię i nazwisko").fill(contact.name);
  await page.getByLabel("Adres e-mail").fill(contact.email);
  await page.getByLabel("Temat").fill(contact.subject);
  await page.getByLabel("Treść wiadomości").fill(contact.message);
  await page.getByRole("button", { name: "Wyślij wiadomość" }).click();
  await expect(page.getByText("Wiadomość została wysłana", { exact: false })).toBeVisible();

  expect((await request.get("/api/admin/messages")).status()).toBe(401);
  expect((await page.request.post("/api/auth/login", { headers, data: admin })).status()).toBe(200);
  await page.goto("/admin/wiadomosci");
  await page.getByLabel("Status wiadomości").selectOption("new");
  await page.getByRole("button", { name: contact.subject }).click();
  await expect(page.getByRole("heading", { name: contact.subject })).toBeVisible();
  await expect(page.getByText(contact.message, { exact: true })).toBeVisible();

  const [response] = await Promise.all([
    page.waitForResponse(response => response.request().method() === "PATCH" && /\/api\/admin\/messages\/\d+\/status$/.test(response.url())),
    page.getByRole("button", { name: "Oznacz jako obsłużoną" }).click(),
  ]);
  expect(response.status()).toBe(204);

  const statusPath = new URL(response.url()).pathname;
  const detailPath = statusPath.replace(/\/status$/, "");
  const handled = await (await page.request.get(detailPath)).json();
  expect(handled).toMatchObject({ status: "handled", subject: contact.subject, handled_at: expect.any(String) });
  expect((await request.get(detailPath)).status()).toBe(401);
  expect((await request.patch(statusPath, { headers, data: { status: "handled" } })).status()).toBe(401);
  expect((await page.request.patch(statusPath, { headers, data: { status: "handled" } })).status()).toBe(204);
  expect((await (await page.request.get(detailPath)).json()).handled_at).toBe(handled.handled_at);

  await expect(page.getByText("Obsłużona", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Wróć do skrzynki" }).click();
  await page.getByLabel("Status wiadomości").selectOption("handled");
  await expect(page.getByRole("button", { name: contact.subject })).toBeVisible();
});
