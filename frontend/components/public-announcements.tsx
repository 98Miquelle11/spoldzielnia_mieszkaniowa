"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  availabilities, procedureStatuses, rentalTypes,
  type AnnouncementKind, type Availability, type ProcedureStatus, type PublicAnnouncement,
} from "@/lib/announcements";
import { formatEventDate } from "@/lib/events";
import { AnnouncementPagination, useAnnouncementPage } from "./announcement-pagination";

const procedureBadgeClass: Record<ProcedureStatus, string> = {
  ANNOUNCED: "text-bg-primary",
  IN_PROGRESS: "text-bg-info",
  EVALUATION: "text-bg-warning",
  CLOSED: "text-bg-success",
  CANCELLED: "text-bg-secondary",
};

const availabilityBadgeClass: Record<Availability, string> = {
  AVAILABLE: "text-bg-success",
  RESERVED: "text-bg-warning",
  RENTED: "text-bg-secondary",
};

function formatNumber(value: number) {
  return new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 2 }).format(value);
}

function rangeError(filters: Record<string, string>) {
  for (const [label, minimum, maximum] of [
    ["Powierzchnia", filters.min_area, filters.max_area],
    ["Cena", filters.min_price, filters.max_price],
  ]) {
    const min = minimum?.trim() ? Number(minimum) : undefined;
    const max = maximum?.trim() ? Number(maximum) : undefined;
    if (min !== undefined && (!Number.isFinite(min) || min < 0) ||
      max !== undefined && (!Number.isFinite(max) || max < 0)) {
      return `${label}: podaj nieujemne wartości liczbowe.`;
    }
    if (min !== undefined && max !== undefined && min > max) {
      return `${label}: wartość „od” nie może być większa niż „do”.`;
    }
  }
  return "";
}

export function PublicAnnouncements({ type, title, filters }: {
  type: AnnouncementKind; title: string; filters: Record<string, string>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [page, setPage] = useState(1);
  const [draft, setDraft] = useState(filters);
  const [filterError, setFilterError] = useState("");
  const { data, error, loading, reload } = useAnnouncementPage<PublicAnnouncement>("/api/announcements", page, type, filters);

  function updateFilters(values: Record<string, string>) {
    const query = new URLSearchParams(Object.entries(values).filter(([, value]) => value !== ""));
    router.push(query.size ? `${pathname}?${query}` : pathname, { scroll: false });
    setPage(1);
  }

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationError = rangeError(draft);
    setFilterError(validationError);
    if (validationError) return;
    updateFilters(draft);
  }

  return <section className="container py-5">
    <h1 className="display-6 fw-semibold mb-4">{title}</h1>
    <form className="card shadow-sm mb-4" onSubmit={applyFilters}>
      <div className="card-body p-4">
        <div className="d-flex flex-wrap justify-content-between align-items-baseline gap-2 mb-3">
          <h2 className="h5 mb-0">Filtry</h2>
          <p className="small text-secondary mb-0">Zawęź listę według parametrów oferty.</p>
        </div>
        <div className="row g-3 align-items-end">
          {type === "TENDER" ? <>
            <div className="col-md-6">
              <label className="form-label" htmlFor="announcement-procedure-filter">Status postępowania</label>
              <select id="announcement-procedure-filter" className="form-select" value={draft.procedure_status ?? ""}
                onChange={event => setDraft(value => ({ ...value, procedure_status: event.target.value }))}>
                <option value="">Wszystkie statusy</option>
                {Object.entries(procedureStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label" htmlFor="announcement-deadline-filter">Termin składania ofert</label>
              <select id="announcement-deadline-filter" className="form-select" value={draft.deadline_status ?? ""}
                onChange={event => setDraft(value => ({ ...value, deadline_status: event.target.value }))}>
                <option value="">Wszystkie terminy</option>
                <option value="ACTIVE">Aktywne</option>
                <option value="ARCHIVED">Zakończone</option>
              </select>
            </div>
          </> : <>
            <div className="col-md-6 col-lg-4">
              <label className="form-label" htmlFor="announcement-rental-type">Rodzaj oferty</label>
              <select id="announcement-rental-type" className="form-select" value={draft.rental_type ?? ""}
                onChange={event => setDraft(value => ({ ...value, rental_type: event.target.value }))}>
                <option value="">Wszystkie rodzaje</option>
                {Object.entries(rentalTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <div className="col-md-6 col-lg-4">
              <label className="form-label" htmlFor="announcement-availability">Dostępność</label>
              <select id="announcement-availability" className="form-select" value={draft.availability ?? ""}
                onChange={event => setDraft(value => ({ ...value, availability: event.target.value }))}>
                <option value="">Każdy status</option>
                {Object.entries(availabilities).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <div className="col-md-6 col-lg-3">
              <label className="form-label" htmlFor="announcement-min-area">Powierzchnia od (m²)</label>
              <input id="announcement-min-area" className="form-control" type="number" min="0" step="0.01"
                value={draft.min_area ?? ""} onChange={event => setDraft(value => ({ ...value, min_area: event.target.value }))} />
            </div>
            <div className="col-md-6 col-lg-3">
              <label className="form-label" htmlFor="announcement-max-area">Powierzchnia do (m²)</label>
              <input id="announcement-max-area" className="form-control" type="number" min="0" step="0.01"
                value={draft.max_area ?? ""} onChange={event => setDraft(value => ({ ...value, max_area: event.target.value }))} />
            </div>
            <div className="col-md-6 col-lg-3">
              <label className="form-label" htmlFor="announcement-min-price">Cena od (zł/mies.)</label>
              <input id="announcement-min-price" className="form-control" type="number" min="0" step="0.01"
                value={draft.min_price ?? ""} onChange={event => setDraft(value => ({ ...value, min_price: event.target.value }))} />
            </div>
            <div className="col-md-6 col-lg-3">
              <label className="form-label" htmlFor="announcement-max-price">Cena do (zł/mies.)</label>
              <input id="announcement-max-price" className="form-control" type="number" min="0" step="0.01"
                value={draft.max_price ?? ""} onChange={event => setDraft(value => ({ ...value, max_price: event.target.value }))} />
            </div>
          </>}
          {filterError && <div className="col-12">
            <p className="small text-danger mb-0" id="announcement-filter-error" role="alert">{filterError}</p>
          </div>}
          <div className="col-12 d-flex flex-wrap gap-2">
            <button type="submit" className="btn btn-primary">Filtruj ogłoszenia</button>
            <button type="button" className="btn btn-outline-secondary" onClick={() => {
              setDraft({});
              setFilterError("");
              updateFilters({});
            }}>Wyczyść filtry</button>
          </div>
        </div>
      </div>
    </form>
    {loading && <p role="status">Ładowanie ogłoszeń…</p>}
    {error && <div className="alert alert-danger" role="alert">
      {error}{" "}<button type="button" className="btn btn-sm btn-outline-danger" onClick={reload}>Spróbuj ponownie</button>
    </div>}
    <div aria-live="polite" aria-busy={loading}>
      {data && (data.items.length === 0 ? <p className="text-secondary">Brak opublikowanych ogłoszeń dla wybranych filtrów.</p> :
        <ul className="list-unstyled d-grid gap-3">
          {data.items.map(item => <li key={item.id}>
            <article className="card shadow-sm">
              <div className="card-body p-4">
                <Link className="h5 d-inline-block fw-semibold text-break mb-2" href={item.details_url}>{item.title}</Link>
                {item.type === "TENDER" ? <div className="d-flex flex-wrap gap-2 align-items-center">
                  <span className={`badge ${procedureBadgeClass[item.procedure_status]}`}>
                    {procedureStatuses[item.procedure_status]}
                  </span>
                  {item.deadline_at && <span className="text-secondary">
                    Termin składania ofert: <time dateTime={item.deadline_at}>{formatEventDate(item.deadline_at)}</time>
                  </span>}
                </div> : <div className="d-flex flex-wrap gap-2 align-items-center">
                  {item.rental_type && <span className="badge text-bg-light border">{rentalTypes[item.rental_type]}</span>}
                  {item.area != null && <span>{formatNumber(item.area)} m²</span>}
                  {item.price != null && <span>{formatNumber(item.price)} zł/mies.</span>}
                  {item.availability && <span className={`badge ${availabilityBadgeClass[item.availability]}`}>
                    {availabilities[item.availability]}
                  </span>}
                </div>}
              </div>
            </article>
          </li>)}
        </ul>
      )}
    </div>
    {!loading && <AnnouncementPagination page={page} hasMore={Boolean(data?.pagination.has_more)} changePage={setPage} />}
  </section>;
}
