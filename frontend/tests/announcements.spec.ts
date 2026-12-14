import { randomUUID } from "node:crypto";
import { expect, test, type APIRequestContext } from "@playwright/test";

const admin = { email: process.env.E2E_ADMIN_EMAIL, password: process.env.E2E_ADMIN_PASSWORD };
const resident = { email: process.env.E2E_RESIDENT_EMAIL, password: process.env.E2E_RESIDENT_PASSWORD };
const api = "/api/admin/announcements";
const publicApi = "/api/announcements";
const window = "/api/calendar/announcement-deadlines?from=2030-03-31&to=2030-04-01";

async function login(client: APIRequestContext, origin: string, account = admin) {
  expect((await client.post("/api/auth/login", { headers: { Origin: origin }, data: account })).status()).toBe(200);
}

test("API zapisuje oba rodzaje ogłoszeń, kontroluje publikację i zwraca terminy kalendarza", async ({ playwright, request, baseURL }) => {
  test.skip(!admin.email || !admin.password || !resident.email || !resident.password, "Wymagane konta admina i mieszkańca w testowej bazie.");
  const origin = new URL(baseURL!).origin;
  const headers = { Origin: origin };
  const editor = await playwright.request.newContext({ baseURL });
  const reader = await playwright.request.newContext({ baseURL });
  const tender = {
    type: "TENDER", title: "Testowy przetarg", slug: `test-przetarg-${randomUUID()}`, content: "Zakres remontu",
    deadline_at: "2030-03-31T00:00:00+01:00", procedure_status: "EVALUATION",
    documents: [{ name: "Specyfikacja", url: "https://docs.example.test/spec.pdf", file_type: "PDF" }],
  };
  const rental = {
    type: "RENTAL", title: "Testowy wynajem", slug: `test-wynajem-${randomUUID()}`,
    premises_description: "Lokal użytkowy 40 m²", contact_info: "lokal@example.test",
    rental_type: "PREMISES", area: 40.5, price: 1800, availability: "AVAILABLE",
  };
  const ids: number[] = [];
  try {
    await login(editor, origin);
    await login(reader, origin, resident);
    for (const [client, status] of [[request, 401], [reader, 403]] as const) {
      expect((await client.get(api)).status()).toBe(status);
      expect((await client.get(`${api}/1`)).status()).toBe(status);
      expect((await client.post(api, { headers, data: tender })).status()).toBe(status);
      expect((await client.put(`${api}/1`, { headers, data: tender })).status()).toBe(status);
      expect((await client.patch(`${api}/1/publication`, { headers, data: { published: true } })).status()).toBe(status);
    }
    expect((await editor.post(api, { headers: { Origin: "https://example.test" }, data: tender })).status()).toBe(403);
    expect((await editor.post(api, { headers: { ...headers, "Content-Type": "text/plain" }, data: "test" })).status()).toBe(415);

    for (const [data, field] of [
      [{ ...tender, content: "   " }, "content"], [{ ...tender, deadline_at: null }, "deadline_at"],
      [{ ...tender, premises_description: "Lokal" }, "premises_description"],
      [{ ...rental, premises_description: "" }, "premises_description"],
      [{ ...rental, contact_info: "" }, "contact_info"],
      [{ ...rental, deadline_at: tender.deadline_at }, "deadline_at"],
      [{ ...tender, procedure_status: "UNKNOWN" }, "procedure_status"],
      [{ ...tender, documents: [{ name: "Nieprawidłowy", url: "javascript:alert(1)", file_type: "PDF" }] }, "documents"],
      [{ ...rental, rental_type: "OTHER" }, "rental_type"],
      [{ ...rental, area: -1 }, "area"],
      [{ ...rental, availability: "UNKNOWN" }, "availability"],
      [{ ...tender, slug: "../zly-adres" }, "slug"],
    ] as const) {
      const bad = await editor.post(api, { headers, data });
      expect(bad.status()).toBe(400);
      expect((await bad.json()).fields[field]).toBeTruthy();
    }
    expect((await editor.post(api, { headers, data: { ...tender, deadline_at: "2030-03-30" } })).status()).toBe(400);
    expect((await editor.post(api, { headers, data: { ...tender, status: "PUBLISHED" } })).status()).toBe(400);
    expect((await request.get(`${publicApi}?type=inny`)).status()).toBe(400);
    expect((await request.get(`${publicApi}?type=RENTAL&type=TENDER`)).status()).toBe(400);
    expect((await request.get(`${publicApi}?limit=51`)).status()).toBe(400);
    expect((await request.get("/api/calendar/announcement-deadlines?from=2030-04-01&to=2030-03-31")).status()).toBe(400);
    expect((await request.get("/api/calendar/announcement-deadlines?from=2030-01-01&to=2035-01-01")).status()).toBe(400);
    expect((await request.get(`${publicApi}/id/9223372036854775807`)).status()).toBe(404);

    async function create(data: object) {
      const response = await editor.post(api, { headers, data });
      expect(response.status()).toBe(201);
      const { id } = await response.json() as { id: number };
      expect(response.headers().location).toBe(`${api}/${id}`);
      ids.push(id);
      return id;
    }
    async function publication(id: number, published: boolean) {
      expect((await editor.patch(`${api}/${id}/publication`, { headers, data: { published } })).status()).toBe(204);
    }
    async function deadlines() {
      const response = await request.get(window);
      expect(response.status()).toBe(200);
      return (await response.json()).items;
    }

    const tenderID = await create(tender);
    const rentalID = await create(rental);
    const outsideID = await create({ ...tender, slug: `${tender.slug}-outside`, deadline_at: "2030-04-01T00:00:00+02:00" });
    for (const [id, slug] of [[tenderID, tender.slug], [rentalID, rental.slug]]) {
      expect((await request.get(`${publicApi}/id/${id}`)).status()).toBe(404);
      expect((await request.get(`${publicApi}/${slug}`)).status()).toBe(404);
    }
    expect((await deadlines()).map((item: { id: string }) => item.id)).not.toContain(`announcement:${tenderID}`);
    const adminTender = await editor.get(`${api}/${tenderID}`).then(response => response.json());
    expect(adminTender).toMatchObject({
      status: "DRAFT", procedure_status: "EVALUATION",
      documents: [{ name: "Specyfikacja", url: "https://docs.example.test/spec.pdf", file_type: "PDF" }],
    });
    const documentID = adminTender.documents[0].id;
    expect((await request.get(`/api/announcements/id/${tenderID}/documents/${documentID}`, { maxRedirects: 0 })).status()).toBe(404);
    const duplicate = await editor.post(api, { headers, data: tender });
    expect(duplicate.status()).toBe(409);
    expect(await duplicate.json()).toMatchObject({ code: "announcement_slug_in_use" });

    await publication(tenderID, true);
    await publication(rentalID, true);
    await publication(outsideID, true);
    const publicTender = await request.get(`${publicApi}/id/${tenderID}`);
    expect(publicTender.status()).toBe(200);
    expect(await publicTender.json()).toMatchObject({
      content: tender.content, deadline_at: "2030-03-30T23:00:00Z", procedure_status: "EVALUATION",
      documents: [{ name: "Specyfikacja", file_type: "PDF", download_url: `/api/announcements/id/${tenderID}/documents/${documentID}` }],
    });
    const documentResponse = await request.get(`/api/announcements/id/${tenderID}/documents/${documentID}`, { maxRedirects: 0 });
    expect(documentResponse.status()).toBe(302);
    expect(documentResponse.headers().location).toBe("https://docs.example.test/spec.pdf");
    const publicRental = await request.get(`${publicApi}/${rental.slug}`);
    expect(publicRental.status()).toBe(200);
    expect(await publicRental.json()).toMatchObject({
      premises_description: rental.premises_description, contact_info: rental.contact_info, deadline_at: null,
      rental_type: "PREMISES", area: 40.5, price: 1800, availability: "AVAILABLE",
    });
    const rentalFilters = new URLSearchParams({
      type: "RENTAL", rental_type: "PREMISES", min_area: "40", max_price: "2000", availability: "AVAILABLE",
    });
    const filteredRental = await request.get(`${publicApi}?${rentalFilters}`).then(response => response.json());
    expect(filteredRental.items.map((item: { id: number }) => item.id)).toContain(rentalID);
    const tenderFilters = await request.get(`${publicApi}?type=TENDER&procedure_status=EVALUATION&deadline_status=ACTIVE`).then(response => response.json());
    expect(tenderFilters.items.map((item: { id: number }) => item.id)).toContain(tenderID);
    const calendar = await deadlines();
    expect(calendar).toEqual(expect.arrayContaining([{
      id: `announcement:${tenderID}`, category: "important", title: tender.title,
      starts_at: "2030-03-30T23:00:00Z", ends_at: "2030-03-30T23:00:00Z", href: `/ogloszenia/id/${tenderID}`,
    }]));
    expect(calendar.map((item: { id: string }) => item.id)).not.toContain(`announcement:${outsideID}`);
    expect(calendar.map((item: { id: string }) => item.id)).not.toContain(`announcement:${rentalID}`);

    const edited = {
      ...tender, content: "Nowy zakres remontu", deadline_at: "2030-03-31T23:59:00+02:00",
      procedure_status: "CLOSED", documents: [{ name: "Wynik", url: "https://docs.example.test/result.pdf", file_type: "PDF" }],
    };
    expect((await editor.put(`${api}/${tenderID}`, { headers, data: edited })).status()).toBe(204);
    expect(await request.get(`${publicApi}/${tender.slug}`).then(response => response.json())).toMatchObject({
      content: edited.content, deadline_at: "2030-03-31T21:59:00Z", procedure_status: "CLOSED",
      documents: [{ name: "Wynik", file_type: "PDF" }],
    });
    expect((await deadlines()).find((item: { id: string }) => item.id === `announcement:${tenderID}`)).toMatchObject({
      starts_at: "2030-03-31T21:59:00Z",
    });

    await publication(tenderID, false);
    await publication(tenderID, false);
    expect((await request.get(`${publicApi}/id/${tenderID}`)).status()).toBe(404);
    expect((await request.get(`${publicApi}/${tender.slug}`)).status()).toBe(404);
    expect((await deadlines()).map((item: { id: string }) => item.id)).not.toContain(`announcement:${tenderID}`);
    const publicList = await request.get(`${publicApi}?type=RENTAL`).then(response => response.json());
    expect(publicList.items.every((item: { type: string }) => item.type === "RENTAL")).toBe(true);
    expect(publicList.items.map((item: { id: number }) => item.id)).toContain(rentalID);
    expect(await request.get(`${publicApi}?type=TENDER&page=1000000`).then(response => response.json())).toMatchObject({
      items: [], pagination: { has_more: false },
    });
  } finally {
    await Promise.all(ids.map(id => editor.patch(`${api}/${id}/publication`, { headers, data: { published: false } })));
    await Promise.all([editor.dispose(), reader.dispose()]);
  }
});

test("długie listy dzielą rekordy bez duplikatów", async ({ page, request, baseURL }) => {
  test.skip(!admin.email || !admin.password, "Wymagane konto admina w testowej bazie.");
  const origin = new URL(baseURL!).origin;
  const headers = { Origin: origin };
  await login(request, origin);
  const marker = randomUUID();
  const ids: number[] = [];
  try {
    for (let index = 0; index < 23; index++) {
      const response = await request.post(api, { headers, data: {
        type: "TENDER", title: `Test listy ${index}`, slug: `strony-${marker}-${index}`,
        content: "Opis przetargu", deadline_at: "2032-01-01T12:00:00Z",
      } });
      expect(response.status()).toBe(201);
      const { id } = await response.json() as { id: number };
      ids.push(id);
      expect((await request.patch(`${api}/${id}/publication`, { headers, data: { published: true } })).status()).toBe(204);
    }

    for (const path of [api, publicApi, "/api/calendar/announcement-deadlines"]) {
      const params = path.includes("/calendar/") ? "from=2032-01-01&to=2032-01-02" : "type=TENDER";
      const allIDs: (number | string)[] = [];
      for (let page = 1; page <= 3; page++) {
        const response = await request.get(`${path}?${params}&limit=10&page=${page}`);
        expect(response.status()).toBe(200);
        const { items, pagination } = await response.json();
        expect(pagination).toMatchObject({ page, limit: 10 });
        if (page < 3) {
          expect(items).toHaveLength(10);
          expect(pagination.has_more).toBe(true);
        } else {
          expect(items.length).toBeLessThanOrEqual(10);
        }
        allIDs.push(...items.map((item: { id: number | string }) => item.id));
      }
      expect(new Set(allIDs).size).toBe(allIDs.length);
      expect(allIDs).toEqual(expect.arrayContaining(path.includes("/calendar/") ? ids.map(id => `announcement:${id}`) : ids));
    }

    await page.goto("/przetargi");
    await expect(page.getByRole("link", { name: "Test listy 22", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Następna" }).click();
    await expect(page.getByText("Strona 2", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Test listy 0", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Test listy 22", exact: true })).toHaveCount(0);
  } finally {
    await Promise.all(ids.map(id => request.patch(`${api}/${id}/publication`, { headers, data: { published: false } })));
  }
});

test("administrator tworzy, edytuje, publikuje i ukrywa ofertę w przeglądarce", async ({ page, browser, baseURL }) => {
  test.skip(!admin.email || !admin.password, "Wymagane konto admina w testowej bazie.");
  const origin = new URL(baseURL!).origin;
  const marker = randomUUID();
  const title = `Oferta lokalu ${marker}`;
  await login(page.request, origin);
  const guestContext = await browser.newContext({ baseURL });
  try {
    const guest = await guestContext.newPage();
    await page.goto("/");
    await page.getByRole("link", { name: "Panel ogłoszeń" }).click();
    await page.getByRole("button", { name: "Dodaj ogłoszenie" }).click();
    await page.getByLabel("Typ ogłoszenia").selectOption("RENTAL");
    await page.getByLabel("Tytuł", { exact: true }).fill(title);
    await page.getByLabel("Rodzaj oferty").selectOption("ROOM");
    await page.getByLabel("Powierzchnia (m², opcjonalnie)").fill("42.5");
    await page.getByLabel("Cena miesięczna (zł, opcjonalnie)").fill("1250");
    await page.getByLabel("Dostępność").selectOption("RESERVED");
    await page.getByLabel("Opis lokalu lub pomieszczenia").fill("Sala na parterze");
    await page.getByLabel("Dane kontaktowe").fill("biuro@example.test");
    await page.getByRole("button", { name: "Zapisz ogłoszenie" }).click();
    const row = page.getByRole("row").filter({ hasText: title });
    await expect(row.getByText("Szkic")).toBeVisible();

    await guest.goto("/wynajem");
    await guest.getByLabel("Powierzchnia od (m²)").fill("50");
    await guest.getByLabel("Powierzchnia do (m²)").fill("10");
    await guest.getByRole("button", { name: "Filtruj ogłoszenia" }).click();
    await expect(guest.locator("main").getByRole("alert")).toContainText("wartość „od” nie może być większa");
    await guest.getByRole("button", { name: "Wyczyść filtry" }).click();
    await expect(guest.getByRole("link", { name: title })).toHaveCount(0);
    await row.getByRole("button", { name: "Edytuj" }).click();
    await page.getByLabel("Opis lokalu lub pomieszczenia").fill("Sala na pierwszym piętrze");
    await page.getByRole("button", { name: "Zapisz ogłoszenie" }).click();
    await row.getByRole("button", { name: "Publikuj" }).click();
    await expect(row.getByText("Opublikowane")).toBeVisible();

    await guest.reload();
    await guest.getByLabel("Rodzaj oferty").selectOption("ROOM");
    await guest.getByLabel("Powierzchnia od (m²)").fill("40");
    await guest.getByLabel("Cena do (zł/mies.)").fill("1500");
    await guest.getByRole("button", { name: "Filtruj ogłoszenia" }).click();
    await expect(guest).toHaveURL(/min_area=40/);
    await guest.reload();
    await expect(guest.getByLabel("Powierzchnia od (m²)")).toHaveValue("40");
    await expect(guest.getByRole("link", { name: title })).toBeVisible();
    await guest.getByRole("link", { name: title }).click();
    await expect(guest.getByRole("heading", { name: title })).toBeVisible();
    await expect(guest).toHaveTitle(new RegExp(`^${title}`));
    await expect(guest.getByText("Sala na pierwszym piętrze")).toBeVisible();
    await expect(guest.getByText("biuro@example.test")).toBeVisible();
    await expect(guest.getByText("Pomieszczenie")).toBeVisible();
    await expect(guest.getByText("42,5 m²")).toBeVisible();
    await expect(guest.getByText(/^1\s?250 zł\/mies\.$/)).toBeVisible();
    await expect(guest.getByText("Zarezerwowane")).toBeVisible();
    const detailsURL = guest.url();

    await row.getByRole("button", { name: "Ukryj" }).click();
    await expect(row.getByText("Ukryte")).toBeVisible();
    await guest.goto(detailsURL);
    await expect(guest.getByRole("heading", { name: "Nie znaleziono strony" })).toBeVisible();
    await expect(guest.getByText("biuro@example.test")).toHaveCount(0);
  } finally {
    await guestContext.close();
  }
});

test("formularz przetargu zapisuje pełny termin i udostępnia stały adres publiczny", async ({ page, request, baseURL }) => {
  test.skip(!admin.email || !admin.password, "Wymagane konto admina w testowej bazie.");
  const origin = new URL(baseURL!).origin;
  await login(page.request, origin);
  const title = `Przetarg z terminem ${randomUUID()}`;
  await page.goto("/admin/ogloszenia");
  await page.getByRole("button", { name: "Dodaj ogłoszenie" }).click();
  await page.getByLabel("Tytuł", { exact: true }).fill(title);
  await page.getByLabel("Opis przetargu").fill("Remont klatki schodowej");
  await page.getByLabel("Status postępowania").selectOption("IN_PROGRESS");
  await page.getByRole("button", { name: "Dodaj odnośnik" }).click();
  await page.getByLabel("Nazwa dokumentu").fill("Warunki przetargu");
  await page.getByLabel("Adres URL (HTTP/HTTPS)").fill("https://docs.example.test/conditions.pdf");
  await page.getByLabel("Typ pliku").fill("PDF");
  await page.getByLabel("Termin składania ofert").fill("2031-07-26T14:15:30");
  const [created] = await Promise.all([
    page.waitForResponse(response => response.url().endsWith(api) && response.request().method() === "POST"),
    page.getByRole("button", { name: "Zapisz ogłoszenie" }).click(),
  ]);
  expect(created.status()).toBe(201);
  const { id } = await created.json();
  try {
    expect((await request.get(`${publicApi}/id/${id}`)).status()).toBe(404);
    const adminDetails = await page.request.get(`${api}/${id}`).then(response => response.json());
    const documentID = adminDetails.documents[0].id;
    expect((await request.get(`/api/announcements/id/${id}/documents/${documentID}`, { maxRedirects: 0 })).status()).toBe(404);
    await page.getByRole("row").filter({ hasText: title }).getByRole("button", { name: "Publikuj" }).click();
    await expect(page.getByRole("row").filter({ hasText: title }).getByText("Opublikowane")).toBeVisible();
    await page.goto(`/ogloszenia/id/${id}`);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await expect(page.locator("main time")).toHaveAttribute("datetime", "2031-07-26T12:15:30Z");
    await expect(page.getByText("W toku")).toBeVisible();
    await expect(page.getByRole("link", { name: "Pobierz" })).toHaveAttribute("href", `/api/announcements/id/${id}/documents/${adminDetails.documents[0].id}`);
  } finally {
    await page.request.patch(`${api}/${id}/publication`, { headers: { Origin: origin }, data: { published: false } });
  }
});
