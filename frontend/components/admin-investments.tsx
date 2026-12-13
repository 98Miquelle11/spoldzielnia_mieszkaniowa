"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useAuth } from "./auth";
import { ProgressBar, StatusBadge } from "./public-investments";
import { ApiRequestError, apiRequest, errorMessage, isSessionExpired } from "@/lib/api";
import {
  dateOnly, formatPeriod, investmentStatuses, isAdminInvestmentDetails, isInvestmentPage,
  type AdminInvestmentDetails, type InvestmentStatus, type InvestmentSummary,
} from "@/lib/investments";

type Draft = {
  id: number | null;
  title: string;
  description: string;
  status: InvestmentStatus;
  progress: string;
  start_date: string;
  end_date: string;
  budget: string;
  contractor: string;
  gallery: string; // jeden adres w wierszu
};
type FieldErrors = Record<string, string>;

const DRAFT_KEY = "admin-investments-draft-v1";
const statusOptions = Object.entries(investmentStatuses) as [InvestmentStatus, string][];

const emptyDraft = (): Draft => ({
  id: null, title: "", description: "", status: "PLANNING", progress: "0",
  start_date: "", end_date: "", budget: "", contractor: "", gallery: "",
});

const toDraft = (item: AdminInvestmentDetails): Draft => ({
  id: item.id, title: item.title, description: item.description, status: item.status,
  progress: String(item.progress), start_date: dateOnly(item.start_date), end_date: dateOnly(item.end_date),
  budget: item.budget === null ? "" : String(item.budget), contractor: item.contractor ?? "",
  gallery: item.gallery_urls.join("\n"),
});

function isDraft(value: unknown): value is Draft {
  if (!value || typeof value !== "object") return false;
  const d = value as Record<string, unknown>;
  return (d.id === null || (typeof d.id === "number" && Number.isSafeInteger(d.id) && d.id > 0)) &&
    typeof d.status === "string" && Object.hasOwn(investmentStatuses, d.status) &&
    ["title", "description", "progress", "start_date", "end_date", "budget", "contractor", "gallery"]
      .every(key => typeof d[key] === "string");
}

function validateDraft(draft: Draft): FieldErrors {
  const errors: FieldErrors = {};
  if (!draft.title.trim()) errors.title = "Tytuł jest wymagany.";
  else if (Array.from(draft.title.trim()).length > 200) errors.title = "Tytuł: maksymalnie 200 znaków.";
  if (!draft.description.trim()) errors.description = "Opis jest wymagany.";
  else if (Array.from(draft.description.trim()).length > 10000) errors.description = "Opis: maksymalnie 10000 znaków.";

  const progress = Number(draft.progress);
  if (draft.progress.trim() === "" || !Number.isInteger(progress) || progress < 0 || progress > 100) {
    errors.progress = "Postęp musi być liczbą całkowitą od 0 do 100.";
  } else if (draft.status === "PLANNING" && progress !== 0) {
    errors.progress = "Inwestycja w planowaniu ma postęp 0%.";
  } else if (draft.status === "COMPLETED" && progress !== 100) {
    errors.progress = "Zakończona inwestycja ma postęp 100%.";
  }
  if (draft.budget.trim() !== "") {
    const budget = Number(draft.budget.replace(",", "."));
    if (!Number.isFinite(budget) || budget < 0) errors.budget = "Budżet musi być kwotą nieujemną.";
  }
  if (draft.start_date && draft.end_date && draft.end_date < draft.start_date) {
    errors.end_date = "Data zakończenia nie może być wcześniejsza niż data rozpoczęcia.";
  }
  if (draft.contractor.trim().length > 255) errors.contractor = "Wykonawca: maksymalnie 255 znaków.";
  return errors;
}

const galleryLines = (value: string) => value.split("\n").map(line => line.trim()).filter(Boolean);

function toInput(draft: Draft) {
  return {
    title: draft.title.trim(),
    description: draft.description.trim(),
    status: draft.status,
    progress: Number(draft.progress),
    start_date: draft.start_date || null,
    end_date: draft.end_date || null,
    budget: draft.budget.trim() === "" ? null : Number(draft.budget.replace(",", ".")),
    contractor: draft.contractor.trim() === "" ? null : draft.contractor.trim(),
    gallery_urls: galleryLines(draft.gallery),
  };
}

export function AdminInvestments() {
  const { user, loading: authLoading, error: authError, reload, setUser } = useAuth();
  const [items, setItems] = useState<InvestmentSummary[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [listStatus, setListStatus] = useState<"loading" | "success" | "error">("loading");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [pageError, setPageError] = useState("");
  const [notice, setNotice] = useState("");
  const [needsLogin, setNeedsLogin] = useState(false);
  const [busy, setBusy] = useState(false);
  const listRequest = useRef(0);
  const restored = useRef(false);

  const isAdmin = user?.role === "admin";
  const draftKey = user ? `${DRAFT_KEY}:${user.id}` : "";

  // Szkic zapisany tuż przed wygaśnięciem sesji wraca po ponownym zalogowaniu.
  useEffect(() => {
    if (!isAdmin || restored.current) return;
    restored.current = true;
    try {
      const saved = sessionStorage.getItem(draftKey);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (isDraft(parsed)) setDraft(parsed);
        else sessionStorage.removeItem(draftKey);
      }
    } catch { /* brak dostępu do sessionStorage nie blokuje panelu */ }
  }, [isAdmin, draftKey]);

  const expire = useCallback(() => { setNeedsLogin(true); setUser(null); }, [setUser]);

  const loadItems = useCallback(async () => {
    const requestID = ++listRequest.current;
    setListStatus("loading");
    setPageError("");
    try {
      const data = await apiRequest<unknown>(`/api/admin/investments?page=${page}&limit=20`);
      if (requestID !== listRequest.current) return;
      if (!isInvestmentPage(data) || data.pagination.page !== page) {
        throw new ApiRequestError("Serwer zwrócił nieprawidłową listę inwestycji.", 0);
      }
      if (data.items.length === 0 && page > 1) { setPage(n => n - 1); return; }
      setItems(data.items);
      setHasMore(data.pagination.has_more);
      setListStatus("success");
    } catch (error) {
      if (requestID !== listRequest.current) return;
      setListStatus("error");
      setPageError(errorMessage(error, "Nie udało się pobrać inwestycji."));
      if (isSessionExpired(error)) expire();
    }
  }, [page, expire]);

  useEffect(() => {
    if (!authLoading && isAdmin) void loadItems();
    return () => { listRequest.current += 1; };
  }, [authLoading, isAdmin, loadItems]);

  function updateDraft(field: keyof Draft, value: string) {
    setDraft(current => {
      if (!current) return current;
      const next = { ...current, [field]: value };
      // Podpowiedź: status wyznacza typowy postęp (planowana 0%, zakończona 100%).
      if (field === "status") {
        if (value === "PLANNING") next.progress = "0";
        if (value === "COMPLETED") next.progress = "100";
      }
      return next;
    });
    setFieldErrors(current => { const next = { ...current }; delete next[field]; return next; });
  }

  function beginCreate() {
    if (draft && !window.confirm("Odrzucić aktualny szkic formularza?")) return;
    setDraft(emptyDraft());
    setFieldErrors({}); setFormError(""); setNotice("");
  }

  function cancelDraft() {
    if (!window.confirm("Odrzucić szkic formularza?")) return;
    setDraft(null); setFieldErrors({}); setFormError("");
    try { sessionStorage.removeItem(draftKey); } catch { /* ignoruj */ }
  }

  async function beginEdit(id: number) {
    if (draft && !window.confirm("Odrzucić aktualny szkic formularza?")) return;
    setBusy(true); setPageError(""); setNotice("");
    try {
      const data = await apiRequest<unknown>(`/api/admin/investments/${id}`);
      if (!isAdminInvestmentDetails(data)) throw new ApiRequestError("Serwer zwrócił nieprawidłowe dane inwestycji.", 0);
      setDraft(toDraft(data)); setFieldErrors({}); setFormError("");
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 404) await loadItems();
      setPageError(errorMessage(error));
      if (isSessionExpired(error)) expire();
    } finally { setBusy(false); }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || busy || !user) return;
    setFormError(""); setNotice("");
    const errors = validateDraft(draft);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) { setFormError("Popraw zaznaczone pola."); return; }

    try { sessionStorage.setItem(draftKey, JSON.stringify(draft)); } catch { /* ignoruj */ }
    setBusy(true);
    try {
      if (draft.id === null) {
        await apiRequest<{ id: number }>("/api/admin/investments", { method: "POST", body: JSON.stringify(toInput(draft)) });
      } else {
        await apiRequest(`/api/admin/investments/${draft.id}`, { method: "PUT", body: JSON.stringify(toInput(draft)) });
      }
      try { sessionStorage.removeItem(draftKey); } catch { /* ignoruj */ }
      setDraft(null); setFieldErrors({}); setNeedsLogin(false);
      setNotice(draft.id === null ? "Inwestycja została zapisana jako ukryta. Opublikuj ją, aby była widoczna publicznie." : "Inwestycja została zapisana.");
      await loadItems();
    } catch (error) {
      setFormError(errorMessage(error));
      setFieldErrors(error instanceof ApiRequestError ? error.fields : {});
      if (isSessionExpired(error)) { setFormError("Sesja wygasła. Zaloguj się ponownie. Szkic formularza został zachowany."); expire(); }
    } finally { setBusy(false); }
  }

  async function togglePublication(item: InvestmentSummary) {
    setBusy(true); setPageError(""); setNotice("");
    try {
      await apiRequest(`/api/admin/investments/${item.id}/publication`, {
        method: "PATCH", body: JSON.stringify({ published: !item.is_published }),
      });
      setNotice(item.is_published ? "Inwestycja została ukryta." : "Inwestycja została opublikowana.");
      await loadItems();
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 404) await loadItems();
      setPageError(errorMessage(error));
      if (isSessionExpired(error)) expire();
    } finally { setBusy(false); }
  }

  const fieldError = (name: string) => fieldErrors[name]
    ? <div id={`error-${name}`} className="invalid-feedback">{fieldErrors[name]}</div> : null;
  const fieldProps = (name: string) => ({
    className: `form-control${fieldErrors[name] ? " is-invalid" : ""}`,
    "aria-invalid": Boolean(fieldErrors[name]),
    "aria-describedby": fieldErrors[name] ? `error-${name}` : undefined,
  });

  if (authLoading) return <div className="container py-5" role="status">Sprawdzanie uprawnień…</div>;
  if (authError) return <section className="container py-5">
    <h1 className="h2">Zarządzanie inwestycjami</h1>
    <p role="alert">{authError}</p>
    <button className="btn btn-primary" onClick={() => void reload()}>Sprawdź ponownie</button>
  </section>;
  if (!user) return <section className="container py-5">
    <h1 className="h2">Zarządzanie inwestycjami</h1>
    <p role={needsLogin ? "alert" : undefined}>{needsLogin ? "Sesja wygasła. Zaloguj się ponownie na konto administratora." : "Zaloguj się na konto administratora."}</p>
    {draft && <p>Twój szkic formularza został zachowany na tej karcie.</p>}
    <Link href="/login?returnTo=/admin/inwestycje" className="btn btn-primary">Zaloguj się</Link>
  </section>;
  if (!isAdmin) return <section className="container py-5">
    <h1 className="h2">Brak uprawnień</h1>
    <p>Ta sekcja jest dostępna wyłącznie dla administratorów.</p>
    <Link href="/" className="btn btn-outline-primary">Wróć na stronę główną</Link>
  </section>;

  return <section className="container py-5">
    <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
      <h1 className="h2 mb-0">Zarządzanie inwestycjami</h1>
      <button type="button" className="btn btn-primary" disabled={busy} onClick={beginCreate}>Dodaj inwestycję</button>
    </div>
    {notice && <div className="alert alert-success" role="status">{notice}</div>}
    {pageError && <div className="alert alert-danger" role="alert">{pageError}</div>}

    {draft && <form className="card shadow-sm mb-4" onSubmit={save} noValidate aria-busy={busy}>
      <div className="card-body p-4">
        <h2 className="h4">{draft.id === null ? "Nowa inwestycja" : "Edytuj inwestycję"}</h2>
        {formError && <div className="alert alert-danger" role="alert">{formError}</div>}
        <fieldset disabled={busy}><div className="row g-3">
          <div className="col-12">
            <label htmlFor="inv-title" className="form-label">Tytuł</label>
            <input {...fieldProps("title")} id="inv-title" value={draft.title} onChange={e => updateDraft("title", e.target.value)} />
            <div className="form-text">Maksymalnie 200 znaków.</div>{fieldError("title")}
          </div>
          <div className="col-md-4">
            <label htmlFor="inv-status" className="form-label">Status inwestycji</label>
            <select {...fieldProps("status")} className={`form-select${fieldErrors.status ? " is-invalid" : ""}`} id="inv-status"
              value={draft.status} onChange={e => updateDraft("status", e.target.value)}>
              {statusOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>{fieldError("status")}
          </div>
          <div className="col-md-4">
            <label htmlFor="inv-progress" className="form-label">Postęp prac (%)</label>
            <input {...fieldProps("progress")} id="inv-progress" type="number" min={0} max={100} step={1}
              value={draft.progress} onChange={e => updateDraft("progress", e.target.value)} />
            {fieldError("progress")}
          </div>
          <div className="col-md-4">
            <label htmlFor="inv-budget" className="form-label">Budżet (zł, opcjonalnie)</label>
            <input {...fieldProps("budget")} id="inv-budget" inputMode="decimal" value={draft.budget}
              onChange={e => updateDraft("budget", e.target.value)} />{fieldError("budget")}
          </div>
          <div className="col-md-6">
            <label htmlFor="inv-start" className="form-label">Data rozpoczęcia (opcjonalnie)</label>
            <input {...fieldProps("start_date")} id="inv-start" type="date" value={draft.start_date}
              onChange={e => updateDraft("start_date", e.target.value)} />{fieldError("start_date")}
          </div>
          <div className="col-md-6">
            <label htmlFor="inv-end" className="form-label">Data zakończenia (opcjonalnie)</label>
            <input {...fieldProps("end_date")} id="inv-end" type="date" value={draft.end_date}
              onChange={e => updateDraft("end_date", e.target.value)} />{fieldError("end_date")}
          </div>
          <div className="col-12">
            <label htmlFor="inv-contractor" className="form-label">Wykonawca (opcjonalnie)</label>
            <input {...fieldProps("contractor")} id="inv-contractor" value={draft.contractor}
              onChange={e => updateDraft("contractor", e.target.value)} />{fieldError("contractor")}
          </div>
          <div className="col-12">
            <label htmlFor="inv-description" className="form-label">Opis inwestycji</label>
            <textarea {...fieldProps("description")} id="inv-description" rows={5} value={draft.description}
              onChange={e => updateDraft("description", e.target.value)} />
            <div className="form-text">Maksymalnie 10000 znaków.</div>{fieldError("description")}
          </div>
          <div className="col-12">
            <label htmlFor="inv-gallery" className="form-label">Adresy zdjęć (opcjonalnie)</label>
            <textarea {...fieldProps("gallery_urls")} id="inv-gallery" rows={3} value={draft.gallery}
              onChange={e => updateDraft("gallery", e.target.value)} />
            <div className="form-text">Jeden adres HTTP lub HTTPS w wierszu, najwyżej 20.</div>{fieldError("gallery_urls")}
          </div>
        </div>
        <div className="d-flex gap-2 mt-4">
          <button type="submit" className="btn btn-primary">{busy ? "Zapisywanie…" : "Zapisz inwestycję"}</button>
          <button type="button" className="btn btn-outline-secondary" onClick={cancelDraft}>Anuluj</button>
        </div></fieldset>
      </div>
    </form>}

    {listStatus === "loading" && <p role="status">Ładowanie inwestycji…</p>}
    {listStatus === "error" && <button type="button" className="btn btn-outline-primary" disabled={busy}
      onClick={() => void loadItems()}>Spróbuj ponownie pobrać listę</button>}
    {listStatus === "success" && items.length === 0 && <p>Brak inwestycji. Dodaj pierwszą inwestycję.</p>}
    {listStatus === "success" && <nav aria-label="Strony inwestycji administratora" className="d-flex flex-wrap align-items-center gap-3 mb-4">
      <button className="btn btn-outline-primary" disabled={busy || page === 1} onClick={() => setPage(n => n - 1)}>Poprzednia strona</button>
      <span aria-live="polite">Strona {page}</span>
      <button className="btn btn-outline-primary" disabled={busy || !hasMore} onClick={() => setPage(n => n + 1)}>Następna strona</button>
    </nav>}
    {listStatus === "success" && items.length > 0 && <div className="d-flex flex-column gap-3">
      {items.map(item => <article className="card shadow-sm" key={item.id}><div className="card-body p-4">
        <div className="d-flex flex-column flex-lg-row justify-content-between gap-3">
          <div className="flex-grow-1">
            <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
              <h2 className="h5 mb-0 text-break">{item.title}</h2>
              <StatusBadge status={item.status} />
              <span className={`badge ${item.is_published ? "text-bg-success" : "text-bg-secondary"}`}>
                {item.is_published ? "Opublikowana" : "Ukryta"}
              </span>
            </div>
            <div className="mb-2"><ProgressBar value={item.progress} title={item.title} /></div>
            <p className="small mb-0">{formatPeriod(item.start_date, item.end_date)}</p>
          </div>
          <div className="d-flex flex-wrap align-items-start gap-2 flex-shrink-0">
            <button type="button" className="btn btn-sm btn-outline-primary" disabled={busy} onClick={() => void beginEdit(item.id)}>Edytuj</button>
            <button type="button" className="btn btn-sm btn-outline-primary" disabled={busy || draft !== null}
              onClick={() => void togglePublication(item)}>{item.is_published ? "Ukryj" : "Opublikuj"}</button>
          </div>
        </div>
      </div></article>)}
    </div>}
  </section>;
}
