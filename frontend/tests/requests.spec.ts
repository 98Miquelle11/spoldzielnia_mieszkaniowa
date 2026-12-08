import { randomUUID } from "node:crypto";
import { expect, test, type APIRequestContext } from "@playwright/test";

const resident = { email: process.env.E2E_RESIDENT_EMAIL, password: process.env.E2E_RESIDENT_PASSWORD };
const otherResident = { email: process.env.E2E_OTHER_RESIDENT_EMAIL, password: process.env.E2E_OTHER_RESIDENT_PASSWORD };
const admin = { email: process.env.E2E_ADMIN_EMAIL, password: process.env.E2E_ADMIN_PASSWORD };
const residentApi = "/api/resident/requests";
const adminApi = "/api/admin/requests";

function samplePDF() {
  let pdf = "%PDF-1.4\n";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] /Resources << >> >>",
  ];
  const offsets = objects.map((object, index) => {
    const offset = pdf.length;
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = pdf.length;
  pdf += `xref\n0 4\n0000000000 65535 f \n${offsets.map(offset => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")}`;
  return Buffer.from(pdf + `trailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
}

const pdf = samplePDF();

async function login(client: APIRequestContext, origin: string, account: typeof resident) {
  const response = await client.post("/api/auth/login", { headers: { Origin: origin }, data: account });
  expect(response.status()).toBe(200);
  return (await response.json()).user;
}

function requestForm(subject: string, extra: Record<string, unknown> = {}) {
  const form = new FormData();
  form.set("request", JSON.stringify({
    type: "general", subject, description: "Opis wniosku", signature_simulated: true, ...extra,
  }));
  return form;
}

function addPDF(form: FormData, filename: string, data: Uint8Array<ArrayBuffer> = new Uint8Array(pdf)) {
  form.append("attachments", new Blob([data], { type: "application/pdf" }), filename);
  return form;
}

test("API utrwala wnioski, ogranicza dostęp i odrzuca błędne załączniki", async ({ playwright, request, baseURL }) => {
  test.skip([resident, otherResident, admin].some(account => !account.email || !account.password),
    "Wymagane dwa różne konta mieszkańców, administrator i testowa baza.");
  const origin = new URL(baseURL!).origin;
  const headers = { Origin: origin };
  const clients = await Promise.all([resident, otherResident, admin].map(() => playwright.request.newContext({ baseURL })));
  const [owner, other, administrator] = clients;
  try {
    const ownerUser = await login(owner, origin, resident);
    const otherUser = await login(other, origin, otherResident);
    const adminUser = await login(administrator, origin, admin);
    expect(ownerUser.id).not.toBe(otherUser.id);

    const marker = randomUUID();
    const create = (client: APIRequestContext, form: FormData) => client.post(residentApi, { headers, multipart: form });
    const creation = await create(owner, addPDF(requestForm(`Wniosek ${marker}`), "wzór.pdf"));
    expect(creation.status()).toBe(201);
    const { id } = await creation.json();
    const detailPath = `${residentApi}/${id}`;
    const statusPath = `${adminApi}/${id}/status`;
    expect(creation.headers().location).toBe(detailPath);
    const detailResponse = await owner.get(detailPath);
    expect(detailResponse.status()).toBe(200);
    const detail = await detailResponse.json();
    expect(detail).toMatchObject({ user_id: ownerUser.id, status: "submitted", history: [{ status: "submitted", changed_by: ownerUser.id }] });
    expect(detail.signature_simulated_at).toBeTruthy();
    expect(detail.attachments).toHaveLength(1);
    expect(detail.attachments[0]).toMatchObject({ filename: "wzór.pdf", content_type: "application/pdf", size_bytes: pdf.length });

    const otherCreation = await create(other, requestForm(`Drugi wniosek ${marker}`));
    expect(otherCreation.status()).toBe(201);
    const { id: otherID } = await otherCreation.json();
    for (const [client, ownID, foreignID] of [[owner, id, otherID], [other, otherID, id]] as const) {
      const response = await client.get(residentApi);
      expect(response.status()).toBe(200);
      const items = (await response.json()).items.map((item: { id: number }) => item.id);
      expect(items).toContain(ownID);
      expect(items).not.toContain(foreignID);
      expect((await client.get(`${residentApi}/${foreignID}`)).status()).toBe(404);
    }
    const adminList = await administrator.get(adminApi);
    expect(adminList.status()).toBe(200);
    expect((await adminList.json()).items.map((item: { id: number }) => item.id)).toEqual(expect.arrayContaining([id, otherID]));
    expect((await administrator.get(`${adminApi}/${id}`)).status()).toBe(200);

    expect((await request.get(detailPath)).status()).toBe(401);
    expect((await create(request, requestForm("Gość"))).status()).toBe(401);
    expect((await other.patch(statusPath, { headers, data: { status: "in_progress" } })).status()).toBe(403);
    expect((await owner.patch(`${residentApi}/${otherID}/status`, { headers, data: { status: "in_progress" } })).status()).toBe(404);
    expect((await request.patch(statusPath, { headers, data: { status: "in_progress" } })).status()).toBe(401);

    const attachmentID = detail.attachments[0].id;
    const downloadPath = `/api/requests/${id}/attachments/${attachmentID}`;
    for (const client of [owner, administrator]) {
      const download = await client.get(downloadPath);
      expect(download.status()).toBe(200);
      expect(await download.body()).toEqual(pdf);
      expect(download.headers()["content-disposition"]).toMatch(/^attachment/);
      expect(download.headers()["cache-control"]).toContain("no-store");
    }
    expect((await request.get(downloadPath)).status()).toBe(401);
    expect((await other.get(downloadPath)).status()).toBe(404);
    expect((await administrator.get(`/api/requests/${otherID}/attachments/${attachmentID}`)).status()).toBe(404);

    const invalidSubject = `Błędny wniosek ${marker}`;
    const tooMany = requestForm(invalidSubject);
    for (let index = 0; index < 4; index++) addPDF(tooMany, `plik-${index}.pdf`);
    const rejected = [
      { form: addPDF(requestForm(invalidSubject), "za-duzy.pdf", new Uint8Array(5 * 1024 * 1024 + 1)), status: 413 },
      { form: addPDF(addPDF(requestForm(invalidSubject), "poprawny.pdf"), "fałszywy.pdf", new TextEncoder().encode("<html>Fałszywy PDF</html>")), status: 400 },
      { form: addPDF(requestForm(invalidSubject), "../niebezpieczny.pdf"), status: 400 },
      { form: tooMany, status: 400 },
      { form: requestForm(invalidSubject, { user_id: otherUser.id }), status: 400 },
    ];
    for (const { form, status } of rejected) expect((await create(owner, form)).status()).toBe(status);
    expect((await owner.post(residentApi, { headers: { Origin: "https://example.test" }, multipart: requestForm(invalidSubject) })).status()).toBe(403);
    expect((await owner.post(residentApi, { headers, data: { subject: invalidSubject } })).status()).toBe(415);
    const ownerAfterErrors = await (await owner.get(residentApi)).json();
    expect(ownerAfterErrors.items.map((item: { subject: string }) => item.subject)).not.toContain(invalidSubject);

    const changeStatus = (status: string) => administrator.patch(statusPath, { headers, data: { status } });
    const forbiddenTransition = await changeStatus("closed");
    expect(forbiddenTransition.status()).toBe(409);
    expect(await forbiddenTransition.json()).toMatchObject({ code: "invalid_status_transition" });
    for (const status of ["in_progress", "in_progress", "closed"]) expect((await changeStatus(status)).status()).toBe(200);
    expect((await changeStatus("rejected")).status()).toBe(409);
    const stored = await (await owner.get(detailPath)).json();
    expect(stored.status).toBe("closed");
    expect(stored.history.map(({ status, changed_by }: { status: string; changed_by: number }) => [status, changed_by])).toEqual([
      ["submitted", ownerUser.id], ["in_progress", adminUser.id], ["closed", adminUser.id],
    ]);
  } finally {
    await Promise.all(clients.map(client => client.dispose()));
  }
});

test("mieszkaniec składa wniosek w przeglądarce, a administrator zmienia jego status", async ({ browser, page, baseURL }) => {
  test.skip([resident, admin].some(account => !account.email || !account.password),
    "Wymagane konto mieszkańca, administrator i testowa baza.");
  const origin = new URL(baseURL!).origin;
  await page.goto("/wnioski/nowy");
  await expect(page.getByRole("link", { name: "Przejdź do logowania" })).toBeVisible();

  await login(page.request, origin, resident);
  await page.reload();
  const subject = `Wniosek z przeglądarki ${randomUUID()}`;
  await page.getByLabel("Rodzaj wniosku").selectOption("repair");
  await page.getByLabel("Temat wniosku", { exact: true }).fill(subject);
  await page.getByLabel("Treść wniosku", { exact: true }).fill("Opis z formularza");
  await page.getByLabel("Załączniki", { exact: true }).setInputFiles({ name: "wniosek.pdf", mimeType: "application/pdf", buffer: pdf });
  await page.getByRole("button", { name: "Wyślij wniosek" }).click();
  await page.getByRole("link", { name: "Otwórz szczegóły wniosku" }).click();
  await expect(page).toHaveURL(/\/wnioski\/\d+$/);
  await expect(page.getByRole("heading", { name: subject })).toBeVisible();
  await expect(page.getByText("Awaria lub naprawa")).toBeVisible();
  const detailURL = page.url();
  const [download] = await Promise.all([
    page.waitForEvent("download"), page.getByRole("link", { name: "Pobierz wniosek.pdf" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("wniosek.pdf");

  const adminContext = await browser.newContext({ baseURL });
  try {
    const adminPage = await adminContext.newPage();
    await login(adminPage.request, origin, admin);
    await adminPage.goto("/admin/wnioski");
    await adminPage.getByRole("link", { name: subject }).click();
    await expect(adminPage.getByRole("heading", { name: subject })).toBeVisible();
    await adminPage.getByLabel("Nowy status").selectOption("in_progress");
    await adminPage.getByRole("button", { name: "Zapisz status" }).click();
    await expect(adminPage.getByText("Status został zapisany.")).toBeVisible();
    await expect(adminPage.getByLabel("Nowy status").locator("option[value=closed]")).toHaveCount(1);

    await page.goto(detailURL);
    await expect(page.getByRole("listitem").filter({ hasText: "W trakcie" })).toBeVisible();
    await page.getByRole("link", { name: "Wróć do listy wniosków" }).click();
    await expect(page.getByRole("link", { name: subject })).toBeVisible();
  } finally {
    await adminContext.close();
  }
});
