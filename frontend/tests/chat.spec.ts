import { randomUUID } from "node:crypto";
import { expect, test, type APIRequestContext } from "@playwright/test";

const admin = { email: process.env.E2E_ADMIN_EMAIL, password: process.env.E2E_ADMIN_PASSWORD };
const resident = { email: process.env.E2E_RESIDENT_EMAIL, password: process.env.E2E_RESIDENT_PASSWORD };
const api = "/api/chat/messages";
const adminApi = "/api/admin/chat/messages";

async function login(client: APIRequestContext, origin: string, account: typeof admin) {
  expect((await client.post("/api/auth/login", { headers: { Origin: origin }, data: account })).status()).toBe(200);
}

const message = (id: number, body: string, over: object = {}) => ({
  id, author_label: `Mieszkaniec #${id}`, author_role: "mieszkaniec", mine: false, body, created_at: "2030-01-01T10:00:00Z", ...over,
});

test("gość nie korzysta z czatu i widzi zaproszenie do logowania", async ({ page }) => {
  await page.route("**/api/auth/me", route => route.fulfill({ json: { user: null } }));
  await page.goto("/czat");
  await expect(page.getByRole("link", { name: "Zaloguj się", exact: true })).toBeVisible();
  await expect(page.getByLabel("Wiadomość")).toHaveCount(0);
});

test("czat: odświeżanie dokłada nowe wiadomości i usuwa ukryte, wysyłanie i limit", async ({ page }) => {
  await page.clock.install();
  await page.route("**/api/auth/me", route => route.fulfill({ json: { user: { id: 7, email: "r@example.test", role: "mieszkaniec" } } }));
  const queries: string[] = [];
  await page.route(/\/api\/chat\/messages(\?.*)?$/, route => {
    const request = route.request();
    if (request.method() === "POST") {
      const text = request.postDataJSON().body as string;
      return text === "spam"
        ? route.fulfill({ status: 429, json: { error: "Za dużo wiadomości w krótkim czasie. Poczekaj chwilę.", code: "chat_rate_limited" } })
        : route.fulfill({ status: 201, json: { item: message(12, text, { mine: true }) } });
    }
    const url = new URL(request.url());
    queries.push(url.search);
    return url.searchParams.has("after_id")
      ? route.fulfill({ json: { items: [message(13, "Nowa od sąsiada")], has_more: false, hidden_ids: [11] } })
      : route.fulfill({ json: { items: [message(10, "Pierwsza"), message(11, "Do ukrycia")], has_more: false, hidden_ids: [] } });
  });
  await page.goto("/czat");
  await expect(page.getByText("Do ukrycia")).toBeVisible();
  await page.clock.fastForward(6000);
  await expect(page.getByText("Nowa od sąsiada")).toBeVisible();
  await expect(page.getByText("Do ukrycia")).toHaveCount(0);
  expect(queries.some(q => q.includes("after_id=11") && q.includes("min_id=10"))).toBe(true);

  await page.getByLabel("Wiadomość").fill("Dzień dobry");
  await page.getByRole("button", { name: "Wyślij wiadomość" }).click();
  await expect(page.getByText("Mieszkaniec #12 (Ty)")).toBeVisible();
  await expect(page.getByLabel("Wiadomość")).toHaveValue("");

  await page.getByLabel("Wiadomość").fill("spam");
  await page.getByRole("button", { name: "Wyślij wiadomość" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("Za dużo wiadomości");
});

test("panel moderacji czatu ukrywa wiadomość", async ({ page }) => {
  await page.route("**/api/auth/me", route => route.fulfill({ json: { user: { id: 1, email: "admin@example.test", role: "admin" } } }));
  await page.route(/\/api\/admin\/chat\/messages(\?.*)?$/, route => route.fulfill({ json: {
    items: [{ id: 5, author_id: 7, author_label: "Mieszkaniec #7", author_role: "mieszkaniec", author_email: "r@example.test",
      body: "Wiadomość do moderacji", created_at: "2030-01-01T10:00:00Z", hidden: false, hidden_at: null, hidden_by: null }],
    pagination: { page: 1, limit: 20, has_more: false },
  } }));
  await page.route("**/api/admin/chat/messages/5/visibility", route => route.fulfill({ status: 204 }));
  await page.goto("/admin/czat");
  await expect(page.getByText("r@example.test")).toBeVisible();
  const sent = page.waitForRequest(r => r.url().endsWith("/messages/5/visibility") && r.method() === "PATCH");
  await page.getByRole("button", { name: "Ukryj", exact: true }).click();
  expect((await sent).postDataJSON()).toEqual({ hidden: true });
  await expect(page.getByText("Wiadomość została ukryta.")).toBeVisible();
});

test("API czatu: dostęp, autor bez e-maila, walidacja, moderacja i hidden_ids", async ({ playwright, request, baseURL }) => {
  test.skip(!admin.email || !admin.password || !resident.email || !resident.password, "Wymagane konta admina i mieszkańca w testowej bazie.");
  const origin = new URL(baseURL!).origin;
  const headers = { Origin: origin };
  const editor = await playwright.request.newContext({ baseURL });
  const reader = await playwright.request.newContext({ baseURL });
  const marker = randomUUID();
  const ids: number[] = [];
  try {
    expect((await request.get(api)).status()).toBe(401);
    expect((await request.post(api, { headers, data: { body: "x" } })).status()).toBe(401);
    await login(editor, origin, admin);
    await login(reader, origin, resident);
    expect((await reader.get(adminApi)).status()).toBe(403);
    expect((await reader.patch(`${adminApi}/1/visibility`, { headers, data: { hidden: true } })).status()).toBe(403);

    expect((await reader.post(api, { headers: { Origin: "https://example.test" }, data: { body: "x" } })).status()).toBe(403);
    expect((await reader.post(api, { headers: { ...headers, "Content-Type": "text/plain" }, data: "x" })).status()).toBe(415);
    for (const bad of ["", "   ", "a".repeat(1001), "zły\u0000znak"]) {
      const response = await reader.post(api, { headers, data: { body: bad } });
      expect(response.status()).toBe(400);
      expect((await response.json()).fields.body).toBeTruthy();
    }
    expect((await reader.post(api, { headers, data: { body: "x", extra: 1 } })).status()).toBe(400);

    const created = await reader.post(api, { headers, data: { body: `Test czatu ${marker}\ndrugi wiersz` } });
    expect(created.status()).toBe(201);
    const { item } = await created.json();
    ids.push(item.id);
    expect(item).toMatchObject({ mine: true, author_role: "mieszkaniec", body: `Test czatu ${marker}\ndrugi wiersz` });
    expect(item.author_label).toMatch(/^Mieszkaniec #\d+$/);
    expect(JSON.stringify(item)).not.toContain(resident.email!);

    const list = await reader.get(`${api}?limit=100`).then(r => r.json());
    expect(list.items.find((m: { id: number }) => m.id === item.id)).toMatchObject({ mine: true });
    expect(JSON.stringify(list)).not.toContain("@");
    const asAdmin = await editor.get(`${api}?limit=100`).then(r => r.json());
    expect(asAdmin.items.find((m: { id: number }) => m.id === item.id)).toMatchObject({ mine: false });
    expect((await reader.get(`${api}?after_id=1&before_id=2`)).status()).toBe(400);
    expect((await reader.get(`${api}?limit=101`)).status()).toBe(400);

    // Moderacja: ukryta znika z czatu, ale pozostaje w panelu i wraca po przywróceniu.
    expect((await editor.patch(`${adminApi}/${item.id}/visibility`, { headers, data: { hidden: true } })).status()).toBe(204);
    expect((await editor.patch(`${adminApi}/${item.id}/visibility`, { headers, data: { hidden: true } })).status()).toBe(204);
    const afterHide = await reader.get(`${api}?limit=100`).then(r => r.json());
    expect(afterHide.items.map((m: { id: number }) => m.id)).not.toContain(item.id);
    const poll = await reader.get(`${api}?after_id=${item.id}&min_id=${item.id}`).then(r => r.json());
    expect(poll.hidden_ids).toContain(item.id);
    const moderation = await editor.get(`${adminApi}?limit=50`).then(r => r.json());
    expect(moderation.items.find((m: { id: number }) => m.id === item.id)).toMatchObject({
      hidden: true, author_email: resident.email, author_role: "mieszkaniec",
    });
    expect((await editor.patch(`${adminApi}/${item.id}/visibility`, { headers, data: { hidden: false } })).status()).toBe(204);
    const restored = await reader.get(`${api}?limit=100`).then(r => r.json());
    expect(restored.items.map((m: { id: number }) => m.id)).toContain(item.id);
    expect((await editor.patch(`${adminApi}/9223372036854775807/visibility`, { headers, data: { hidden: true } })).status()).toBe(404);
    expect((await editor.patch(`${adminApi}/${item.id}/visibility`, { headers, data: {} })).status()).toBe(400);
  } finally {
    await Promise.all(ids.map(id => editor.patch(`${adminApi}/${id}/visibility`, { headers, data: { hidden: true } })));
    await Promise.all([editor.dispose(), reader.dispose()]);
  }
});
