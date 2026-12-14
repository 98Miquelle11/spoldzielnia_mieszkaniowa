import { test, expect } from "@playwright/test";
import { routes, pageHref } from "../lib/routes";

test.beforeEach(async ({ page }) => {
  await page.route("**/api/auth/me", route => route.fulfill({ json: { user: null } }));
  await page.route("**/api/events?*", route => route.fulfill({ json: {
    items: [], pagination: { page: 1, limit: 20, has_more: false },
  } }));
  await page.route("**/api/content/structure", route => route.fulfill({ json: { items: [
    { id: 1, organ: "Walne zgromadzenie", position: "Członkowie", competencies: "Uchwały", sort_order: 1 },
  ] } }));
  await page.route("**/api/content/history", route => route.fulfill({ json: { items: [
    { id: 1, year: "1978", title: "Start", text: "Opis", sort_order: 1 },
  ] } }));
  await page.route("**/api/content/documents?*", route => route.fulfill({ json: {
    items: [
      { id: 1, section: "DRUKI", category: "Wnioski", title: "Dokument A", purpose: "Cel A", file_name: "a.html", file_type: "text/html", file_size: 20, is_published: true, updated_at: "2024-01-01T10:00:00Z", download_url: "/api/content/documents/1/download" },
      { id: 2, section: "DRUKI", category: "Wnioski", title: "Dokument B", purpose: "Cel B", file_name: "b.html", file_type: "text/html", file_size: 20, is_published: true, updated_at: "2024-01-01T11:00:00Z", download_url: "/api/content/documents/2/download" },
    ],
    categories: ["Wnioski"],
  } }));
  await page.route("**/api/content/documents/*/download", route => route.fulfill({
    status: 200,
    headers: { "content-type": "text/html" },
    body: "<h1>Dokument</h1>",
  }));
});

for (const route of routes) {
  test(`dymny test trasy ${pageHref(route.slug)}`, async ({ page }) => {
    const response = await page.goto(pageHref(route.slug));
    expect(response?.status()).toBe(200);
    const heading = route.slug === "start" ? "Witaj w Mirmiłowie"
      : route.title;
    await expect(page.locator("main h1")).toHaveText(heading);
    await expect(page.locator("main")).not.toContainText("Wydarzenie niedostępne");
    if (route.slug === "start") await expect(page.locator("main article")).toHaveCount(6);
  });
}

test("powrót z kontaktu prowadzi na stronę główną", async ({ page }) => {
  await page.goto("/kontakt");
  await page.getByRole("link", { name: "Wróć na stronę główną" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { name: "Witaj w Mirmiłowie" })).toBeVisible();
});

test("menu administratora jest rozwinięte na laptopach i nie przepełnia ekranu", async ({ page }) => {
  await page.route("**/api/auth/me", route => route.fulfill({ json: { user: { id: 1, email: "admin@example.test", role: "admin" } } }));
  await page.goto("/");
  for (const width of [992, 1024, 1199, 1200, 1280, 1399, 1400]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByRole("button", { name: "Rozwiń menu" })).toBeHidden();
    await expect(page.getByRole("link", { name: "Panel wydarzeń" })).toBeVisible();
    const logout = page.getByRole("button", { name: "Wyloguj się" });
    await expect(logout).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const box = await logout.boundingBox();
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
  }
});

test("katalogi udostępniają pliki dokumentów do pobrania", async ({ page }) => {
  await page.unroute("**/api/content/documents?*");
  await page.unroute("**/api/content/documents/*/download");
  for (const path of ["/druki", "/regulaminy"] as const) {
    await page.goto(path);
    const links = page.getByRole("link", { name: /^Pobierz / });
    await expect(links.first()).toBeVisible();

    for (const link of await links.all()) {
      await expect(link).toHaveAttribute("download", "");
      const href = await link.getAttribute("href");
      expect(href).toMatch(/^\/api\/content\/documents\/\d+\/download$/);
      const response = await page.request.get(href!);
      expect(response.ok()).toBe(true);
      expect(await response.text()).toContain("<h1>");
    }

    const preview = page.getByRole("link", { name: /^Otwórz / }).first();
    const previewURL = await preview.getAttribute("href");
    expect(previewURL).toMatch(/\?view=inline$/);
    const response = await page.request.get(previewURL!);
    expect(response.headers()["content-disposition"]).toMatch(/^inline/);
    expect(response.headers()["content-security-policy"]).toContain("sandbox");

    const download = page.waitForEvent("download");
    await links.first().click();
    expect((await download).suggestedFilename()).toMatch(/\.html$/);
  }
});
