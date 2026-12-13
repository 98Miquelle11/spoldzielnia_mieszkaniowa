import { randomUUID } from "node:crypto";
import { expect, test, type APIRequestContext } from "@playwright/test";

const admin = { email: process.env.E2E_ADMIN_EMAIL, password: process.env.E2E_ADMIN_PASSWORD };
const resident = { email: process.env.E2E_RESIDENT_EMAIL, password: process.env.E2E_RESIDENT_PASSWORD };
const adminApi = "/api/admin/investments";
const publicApi = "/api/investments";

async function login(client: APIRequestContext, origin: string, account = admin) {
  expect((await client.post("/api/auth/login", { headers: { Origin: origin }, data: account })).status()).toBe(200);
}

const summary = (over: object = {}) => ({
  id: 1, title: "Remont dachu", status: "IN_PROGRESS", progress: 40,
  start_date: "2030-03-01T00:00:00Z", end_date: "2030-09-30T00:00:00Z", is_published: true, ...over,
});
const listPage = (items: unknown[], page = 1, hasMore = false) => ({ items, pagination: { page, limit: 12, has_more: hasMore } });

test("publiczna lista inwestycji: postęp, filtr statusu w adresie i stronicowanie", async ({ page }) => {
  const pages: number[] = [];
  await page.route(/\/api\/investments(\?.*)?$/, route => {
    const url = new URL(route.request().url());
    const number = Number(url.searchParams.get("page"));
    pages.push(number);
    return route.fulfill({ json: listPage([summary({ id: number, title: `Inwestycja ${number}` })], number, number === 1) });
  });
  await page.goto("/inwestycje");
  await expect(page.getByRole("heading", { name: "Inwestycja 1", exact: true })).toBeVisible();
  await expect(page.getByRole("progressbar", { name: "Postęp: Inwestycja 1" })).toHaveAttribute("aria-valuenow", "40");
  await page.getByRole("button", { name: "Następna strona" }).click();
  await expect(page.getByRole("heading", { name: "Inwestycja 2", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Następna strona" })).toBeDisabled();
  expect(pages).toEqual([1, 2]);

  await page.getByRole("link", { name: "Zakończona", exact: true }).click();
  await expect(page).toHaveURL(/status=COMPLETED/);
  await page.reload();
  await expect(page.getByRole("link", { name: "Zakończona", exact: true })).toHaveAttribute("aria-current", "page");
  await page.goto("/inwestycje?status=BLAD");
  await expect(page.locator("main").getByRole("alert")).toContainText("Nieznany filtr");
});

test("szczegóły inwestycji, błąd połączenia z ponowieniem i niedostępna inwestycja", async ({ page }) => {
  await page.route(/\/api\/investments\/\d+$/, route => route.fulfill({ json: {
    ...summary({ id: 5 }), is_published: undefined, description: "Opis\nDrugi akapit", budget: 1500.5,
    contractor: "Dach-Bud", gallery_urls: [], created_at: "2030-01-01T00:00:00Z", updated_at: "2030-01-01T00:00:00Z",
  } }));
  await page.goto("/inwestycje/5");
  await expect(page.getByRole("heading", { name: "Remont dachu" })).toBeVisible();
  await expect(page.locator("main")).toContainText("Drugi akapit");
  await expect(page.locator("main")).toContainText("Dach-Bud");

  let fail = true;
  await page.route(/\/api\/investments(\?.*)?$/, route => fail ? route.abort() : route.fulfill({ json: listPage([]) }));
  await page.goto("/inwestycje");
  await expect(page.locator("main").getByRole("alert")).toContainText("Nie można połączyć");
  fail = false;
  await page.getByRole("button", { name: "Spróbuj ponownie", exact: true }).click();
  await expect(page.getByText("Brak inwestycji w tej kategorii.")).toBeVisible();

  await page.route(/\/api\/investments\/9$/, route => route.fulfill({ status: 404, json: { error: "Nie znaleziono inwestycji." } }));
  await page.goto("/inwestycje/9");
  await expect(page.getByRole("heading", { name: "Inwestycja niedostępna" })).toBeVisible();
});

test("panel administratora: walidacja postępu i zapis dat, statusu i postępu", async ({ page }) => {
  await page.route("**/api/auth/me", route => route.fulfill({ json: { user: { id: 1, email: "admin@example.test", role: "admin" } } }));
  const details = { ...summary({ id: 3, is_published: false }), description: "Opis", budget: null, contractor: null,
    gallery_urls: [], created_at: "2030-01-01T00:00:00Z", updated_at: "2030-01-01T00:00:00Z" };
  await page.route(/\/api\/admin\/investments(\?.*)?$/, route => route.fulfill({ json: listPage([summary({ id: 3, is_published: false })]) }));
  await page.route("**/api/admin/investments/3", route => route.request().method() === "PUT"
    ? route.fulfill({ status: 204 }) : route.fulfill({ json: details }));
  page.on("dialog", dialog => void dialog.accept());
  await page.goto("/admin/inwestycje");
  await page.getByRole("button", { name: "Edytuj", exact: true }).click();
  await page.getByLabel("Status inwestycji").selectOption("COMPLETED");
  await page.getByLabel("Postęp prac (%)").fill("90");
  await page.getByRole("button", { name: "Zapisz inwestycję" }).click();
  await expect(page.getByText("Zakończona inwestycja ma postęp 100%.")).toBeVisible();

  await page.getByLabel("Status inwestycji").selectOption("IN_PROGRESS");
  await page.getByLabel("Postęp prac (%)").fill("75");
  await page.getByLabel("Data zakończenia (opcjonalnie)").fill("2030-12-31");
  const sent = page.waitForRequest(r => r.url().endsWith("/api/admin/investments/3") && r.method() === "PUT");
  await page.getByRole("button", { name: "Zapisz inwestycję" }).click();
  expect((await sent).postDataJSON()).toMatchObject({ status: "IN_PROGRESS", progress: 75, start_date: "2030-03-01", end_date: "2030-12-31" });
  await expect(page.getByText("Inwestycja została zapisana.")).toBeVisible();
});

test("API inwestycji: uprawnienia, walidacja, publikacja, filtry i edycja", async ({ playwright, request, baseURL }) => {
  test.skip(!admin.email || !admin.password || !resident.email || !resident.password, "Wymagane konta admina i mieszkańca w testowej bazie.");
  const origin = new URL(baseURL!).origin;
  const headers = { Origin: origin };
  const editor = await playwright.request.newContext({ baseURL });
  const reader = await playwright.request.newContext({ baseURL });
  const body = {
    title: `Test inwestycji ${randomUUID()}`, description: "Wymiana pokrycia", status: "IN_PROGRESS", progress: 40,
    budget: 1500.5, start_date: "2030-03-01", end_date: "2030-09-30", contractor: "Dach-Bud",
    gallery_urls: ["https://example.test/a.jpg"],
  };
  let id = 0;
  try {
    await login(editor, origin);
    await login(reader, origin, resident);
    for (const [client, status] of [[request, 401], [reader, 403]] as const) {
      expect((await client.get(adminApi)).status()).toBe(status);
      expect((await client.post(adminApi, { headers, data: body })).status()).toBe(status);
      expect((await client.put(`${adminApi}/1`, { headers, data: body })).status()).toBe(status);
      expect((await client.patch(`${adminApi}/1/publication`, { headers, data: { published: true } })).status()).toBe(status);
    }
    expect((await editor.post(adminApi, { headers: { Origin: "https://example.test" }, data: body })).status()).toBe(403);
    expect((await editor.post(adminApi, { headers: { ...headers, "Content-Type": "text/plain" }, data: "x" })).status()).toBe(415);

    for (const [data, field] of [
      [{ ...body, title: "  " }, "title"], [{ ...body, status: "DONE" }, "status"],
      [{ ...body, progress: 101 }, "progress"], [{ ...body, status: "PLANNING", progress: 10 }, "progress"],
      [{ ...body, status: "COMPLETED", progress: 50 }, "progress"], [{ ...body, budget: -5 }, "budget"],
      [{ ...body, start_date: "01.03.2030" }, "start_date"], [{ ...body, end_date: "2030-02-01" }, "end_date"],
      [{ ...body, gallery_urls: ["javascript:alert(1)"] }, "gallery_urls"],
    ] as const) {
      const bad = await editor.post(adminApi, { headers, data });
      expect(bad.status()).toBe(400);
      expect((await bad.json()).fields[field]).toBeTruthy();
    }
    expect((await editor.post(adminApi, { headers, data: { ...body, is_published: true } })).status()).toBe(400);
    expect((await request.get(`${publicApi}?status=BLAD`)).status()).toBe(400);
    expect((await request.get(`${publicApi}?status=PLANNING&status=COMPLETED`)).status()).toBe(400);
    expect((await request.get(`${publicApi}/0`)).status()).toBe(400);
    expect((await request.get(`${publicApi}/9223372036854775807`)).status()).toBe(404);

    const created = await editor.post(adminApi, { headers, data: body });
    expect(created.status()).toBe(201);
    id = (await created.json()).id;
    expect(created.headers().location).toBe(`${adminApi}/${id}`);
    // Nowa inwestycja jest ukryta.
    expect((await request.get(`${publicApi}/${id}`)).status()).toBe(404);
    const hiddenList = await request.get(`${publicApi}?status=IN_PROGRESS&limit=50`).then(r => r.json());
    expect(hiddenList.items.map((item: { id: number }) => item.id)).not.toContain(id);
    expect(await editor.get(`${adminApi}/${id}`).then(r => r.json())).toMatchObject({ is_published: false, progress: 40 });

    expect((await editor.patch(`${adminApi}/${id}/publication`, { headers, data: { published: true } })).status()).toBe(204);
    expect((await editor.patch(`${adminApi}/${id}/publication`, { headers, data: { published: true } })).status()).toBe(204);
    const publicItem = await request.get(`${publicApi}/${id}`);
    expect(publicItem.status()).toBe(200);
    expect(await publicItem.json()).toMatchObject({
      title: body.title, status: "IN_PROGRESS", progress: 40, budget: 1500.5, contractor: "Dach-Bud",
      gallery_urls: ["https://example.test/a.jpg"],
    });
    const filtered = await request.get(`${publicApi}?status=IN_PROGRESS&limit=50`).then(r => r.json());
    expect(filtered.items.map((item: { id: number }) => item.id)).toContain(id);
    const other = await request.get(`${publicApi}?status=ON_HOLD&limit=50`).then(r => r.json());
    expect(other.items.map((item: { id: number }) => item.id)).not.toContain(id);

    const edited = { ...body, progress: 80, end_date: "2030-12-31", status: "ON_HOLD", budget: null, contractor: null, gallery_urls: [] };
    expect((await editor.put(`${adminApi}/${id}`, { headers, data: edited })).status()).toBe(204);
    expect(await request.get(`${publicApi}/${id}`).then(r => r.json())).toMatchObject({
      status: "ON_HOLD", progress: 80, budget: null, contractor: null, gallery_urls: [],
    });
    expect((await editor.put(`${adminApi}/9223372036854775807`, { headers, data: edited })).status()).toBe(404);

    expect((await editor.patch(`${adminApi}/${id}/publication`, { headers, data: { published: false } })).status()).toBe(204);
    expect((await request.get(`${publicApi}/${id}`)).status()).toBe(404);
  } finally {
    if (id) await editor.patch(`${adminApi}/${id}/publication`, { headers, data: { published: false } });
    await Promise.all([editor.dispose(), reader.dispose()]);
  }
});
