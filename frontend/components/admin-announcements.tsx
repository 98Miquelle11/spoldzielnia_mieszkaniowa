"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  announcementKinds, announcementStatuses, availabilities, procedureStatuses, rentalTypes,
  AnnouncementError, fetchAnnouncements,
  type AdminAnnouncement, type AdminAnnouncementDetails, type AnnouncementDocument, type AnnouncementKind,
} from "@/lib/announcements";
import { formatEventDate } from "@/lib/events";
import { AnnouncementPagination, useAnnouncementPage } from "./announcement-pagination";
import { useAuth } from "./auth";

const apiPath = "/api/admin/announcements";
const jsonHeaders = { "Content-Type": "application/json" };

function message(error: unknown) {
  return error instanceof AnnouncementError ? error.message : "Nie udało się połączyć z serwerem.";
}

function nullableNumber(value: FormDataEntryValue | null): number | null {
  if (typeof value !== "string" || value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function toLocalInput(value: string) {
  const date = new Date(value);
  const twoDigits = (number: number) => String(number).padStart(2, "0");
  const day = [String(date.getFullYear()).padStart(4, "0"), twoDigits(date.getMonth() + 1), twoDigits(date.getDate())].join("-");
  const clock = [date.getHours(), date.getMinutes(), date.getSeconds()].map(twoDigits).join(":");
  return `${day}T${clock}`;
}

function slugFrom(title: string) {
  return title.toLowerCase().replaceAll("ł", "l").normalize("NFD").replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function AnnouncementForm({ item, defaultType, close, saved }: {
  item: AdminAnnouncementDetails | null;
  defaultType: AnnouncementKind;
  close: () => void;
  saved: () => void;
}) {
  const [type, setType] = useState<AnnouncementKind>(item?.type ?? defaultType);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [documents, setDocuments] = useState<AnnouncementDocument[]>(item?.documents ?? []);
  const originalDeadline = item?.deadline_at ?? null;
  const localDeadline = originalDeadline ? toLocalInput(originalDeadline) : "";
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  function fieldError(field: string) {
    return fields[field] && <p className="small text-danger mb-0" id={`announcement-error-${field}`}>{fields[field]}</p>;
  }

  function fieldState(field: string) {
    return {
      "aria-invalid": Boolean(fields[field]),
      "aria-describedby": fields[field] ? `announcement-error-${field}` : undefined,
    };
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const data = new FormData(event.currentTarget);
    const title = String(data.get("title"));
    const slug = String(data.get("slug")).trim() || slugFrom(title);
    let deadline: string | null = null;
    setError("");
    setFields({});
    if (type === "TENDER") {
      const input = String(data.get("deadline_at"));
      const value = input.length === 16 ? `${input}:00` : input;
      if (originalDeadline && value === localDeadline) {
        deadline = originalDeadline;
      } else {
        const date = new Date(value);
        if (!Number.isFinite(date.getTime()) || toLocalInput(date.toISOString()) !== value) {
          setFields({ deadline_at: "Podaj godzinę istniejącą w strefie przeglądarki." });
          return;
        }
        deadline = date.toISOString();
      }
    }

    setBusy(true);
    try {
      await fetchAnnouncements(item ? `${apiPath}/${item.id}` : apiPath, {
        method: item ? "PUT" : "POST", headers: jsonHeaders, signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          type, title, slug, deadline_at: deadline,
          content: data.get("content"),
          procedure_status: type === "TENDER" ? data.get("procedure_status") : "ANNOUNCED",
          rental_type: type === "RENTAL" ? data.get("rental_type") : null,
          area: type === "RENTAL" ? nullableNumber(data.get("area")) : null,
          price: type === "RENTAL" ? nullableNumber(data.get("price")) : null,
          availability: type === "RENTAL" ? data.get("availability") : null,
          premises_description: type === "RENTAL" ? data.get("premises_description") : null,
          contact_info: type === "RENTAL" ? data.get("contact_info") : null,
          documents: type === "TENDER" ? documents.map(({ name, url, file_type }) => ({ name, url, file_type })) : [],
        }),
      });
      saved();
    } catch (error) {
      setError(message(error));
      if (error instanceof AnnouncementError) setFields(error.fields);
    } finally {
      setBusy(false);
    }
  }

  return <form className="card shadow-sm mb-4" onSubmit={submit}>
    <div className="card-body p-4">
      <h2 className="h4 mb-3">{item ? "Edytuj ogłoszenie" : "Nowe ogłoszenie"}</h2>
      {error && <p className="alert alert-danger" role="alert">{error}</p>}
      <fieldset disabled={busy}>
        <div className="row g-3">
          <div className="col-md-4">
            <label htmlFor="announcement-type" className="form-label">Typ ogłoszenia</label>
            <select id="announcement-type" className="form-select" value={type} onChange={event => setType(event.target.value as AnnouncementKind)} {...fieldState("type")}>
              {Object.entries(announcementKinds).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
            </select>
            {fieldError("type")}
          </div>
          <div className="col-md-8">
            <label htmlFor="announcement-title" className="form-label">Tytuł</label>
            <input id="announcement-title" name="title" className="form-control" defaultValue={item?.title} maxLength={200} required {...fieldState("title")} />
            {fieldError("title")}
          </div>
          <div className="col-12">
            <label htmlFor="announcement-slug" className="form-label">Adres w ogłoszeniach (slug)</label>
            <input id="announcement-slug" name="slug" className="form-control" defaultValue={item?.slug} maxLength={220} {...fieldState("slug")} />
            {!item && <div className="form-text">Puste pole uzupełnimy na podstawie tytułu.</div>}
            {fieldError("slug")}
          </div>
          <div className="col-12">
            <label htmlFor="announcement-content" className="form-label">{type === "TENDER" ? "Opis przetargu" : "Dodatkowy opis (opcjonalnie)"}</label>
            <textarea id="announcement-content" name="content" className="form-control" defaultValue={item?.content} rows={4} required={type === "TENDER"} {...fieldState("content")} />
            {fieldError("content")}
          </div>
          {type === "TENDER" ? (
            <>
              <div className="col-md-6">
                <label htmlFor="announcement-deadline" className="form-label">Termin składania ofert</label>
                <input id="announcement-deadline" name="deadline_at" type="datetime-local" step="1" defaultValue={localDeadline} className="form-control" required {...fieldState("deadline_at")} />
                <div className="form-text">Strefa przeglądarki: {timeZone}. Publiczny widok pokazuje czas Warszawy.</div>
                {fieldError("deadline_at")}
              </div>
              <div className="col-md-6">
                <label htmlFor="announcement-procedure-status" className="form-label">Status postępowania</label>
                <select id="announcement-procedure-status" name="procedure_status" className="form-select" defaultValue={item?.procedure_status ?? "ANNOUNCED"} {...fieldState("procedure_status")}>
                  {Object.entries(procedureStatuses).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
                </select>
                {fieldError("procedure_status")}
              </div>
              <div className="col-12">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                  <h3 className="h5 mb-0">Dokumenty przetargowe</h3>
                  <span className="small text-secondary">{documents.length}/10</span>
                  <button type="button" className="btn btn-sm btn-outline-primary" disabled={documents.length >= 10} onClick={() =>
                    setDocuments(value => [...value, { name: "", url: "", file_type: "PDF" }])}>
                    Dodaj odnośnik
                  </button>
                </div>
                <div className="rounded border p-3 bg-light">
                  {documents.length === 0 && <p className="small text-secondary mb-0">Nie dodano jeszcze dokumentów.</p>}
                  {documents.map((document, index) => <div className={`row g-2 align-items-end ${index < documents.length - 1 ? "mb-3 pb-3 border-bottom" : ""}`} key={document.id ?? `new-${index}`}>
                    <div className="col-md-4">
                      <label className="form-label" htmlFor={`announcement-document-name-${index}`}>Nazwa dokumentu</label>
                      <input id={`announcement-document-name-${index}`} className="form-control" value={document.name}
                        maxLength={255} required onChange={event => setDocuments(value => value.map((entry, current) =>
                          current === index ? { ...entry, name: event.target.value } : entry))} />
                    </div>
                    <div className="col-md-5">
                      <label className="form-label" htmlFor={`announcement-document-url-${index}`}>Adres URL (HTTP/HTTPS)</label>
                      <input id={`announcement-document-url-${index}`} className="form-control" type="url" value={document.url ?? ""}
                        maxLength={2048} required onChange={event => setDocuments(value => value.map((entry, current) =>
                          current === index ? { ...entry, url: event.target.value } : entry))} />
                    </div>
                    <div className="col-md-2">
                      <label className="form-label" htmlFor={`announcement-document-type-${index}`}>Typ pliku</label>
                      <input id={`announcement-document-type-${index}`} className="form-control" value={document.file_type}
                        maxLength={80} required onChange={event => setDocuments(value => value.map((entry, current) =>
                          current === index ? { ...entry, file_type: event.target.value } : entry))} />
                    </div>
                    <div className="col-md-1">
                      <button type="button" className="btn btn-outline-danger w-100" aria-label={`Usuń ${document.name || "dokument"}`}
                        onClick={() => setDocuments(value => value.filter((_, current) => current !== index))}>Usuń</button>
                    </div>
                  </div>)}
                </div>
                {fieldError("documents")}
                <p className="form-text mb-0">Linki będą dostępne publicznie po opublikowaniu przetargu.</p>
              </div>
            </>
          ) : <>
            <div className="col-md-6">
              <label htmlFor="announcement-rental-type" className="form-label">Rodzaj oferty</label>
              <select id="announcement-rental-type" name="rental_type" className="form-select" defaultValue={item?.rental_type ?? "PREMISES"} {...fieldState("rental_type")}>
                {Object.entries(rentalTypes).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
              </select>
              {fieldError("rental_type")}
            </div>
            <div className="col-md-6">
              <label htmlFor="announcement-availability" className="form-label">Dostępność</label>
              <select id="announcement-availability" name="availability" className="form-select" defaultValue={item?.availability ?? "AVAILABLE"} {...fieldState("availability")}>
                {Object.entries(availabilities).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
              </select>
              {fieldError("availability")}
            </div>
            <div className="col-md-6">
              <label htmlFor="announcement-area" className="form-label">Powierzchnia (m², opcjonalnie)</label>
              <input id="announcement-area" name="area" type="number" min="0.01" step="0.01" className="form-control" defaultValue={item?.area ?? ""} {...fieldState("area")} />
              {fieldError("area")}
            </div>
            <div className="col-md-6">
              <label htmlFor="announcement-price" className="form-label">Cena miesięczna (zł, opcjonalnie)</label>
              <input id="announcement-price" name="price" type="number" min="0" step="0.01" className="form-control" defaultValue={item?.price ?? ""} {...fieldState("price")} />
              {fieldError("price")}
            </div>
            <div className="col-12">
              <label htmlFor="announcement-premises" className="form-label">Opis lokalu lub pomieszczenia</label>
              <textarea id="announcement-premises" name="premises_description" className="form-control" defaultValue={item?.premises_description ?? ""} rows={3} required {...fieldState("premises_description")} />
              {fieldError("premises_description")}
            </div>
            <div className="col-12">
              <label htmlFor="announcement-contact" className="form-label">Dane kontaktowe</label>
              <textarea id="announcement-contact" name="contact_info" className="form-control" defaultValue={item?.contact_info ?? ""} rows={2} required {...fieldState("contact_info")} />
              {fieldError("contact_info")}
            </div>
          </>}
        </div>
        <div className="d-flex flex-wrap gap-2 mt-4">
          <button type="submit" className="btn btn-primary">{busy ? "Zapisywanie…" : "Zapisz ogłoszenie"}</button>
          <button type="button" className="btn btn-outline-secondary" onClick={close}>Anuluj</button>
        </div>
      </fieldset>
    </div>
  </form>;
}

function AdminAnnouncementList() {
  const [type, setType] = useState<AnnouncementKind | "">("");
  const [page, setPage] = useState(1);
  const [editor, setEditor] = useState<AdminAnnouncementDetails | null>();
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const { data, error: listError, loading, reload } = useAnnouncementPage<AdminAnnouncement>(apiPath, page, type);

  async function edit(id: number) {
    setWorking(true);
    setError("");
    setNotice("");
    try {
      setEditor(await fetchAnnouncements<AdminAnnouncementDetails>(`${apiPath}/${id}`, { signal: AbortSignal.timeout(15000) }));
    } catch (error) {
      setError(message(error));
    } finally {
      setWorking(false);
    }
  }

  async function publish(item: AdminAnnouncement) {
    const published = item.status !== "PUBLISHED";
    setWorking(true);
    setError("");
    setNotice("");
    try {
      await fetchAnnouncements(`${apiPath}/${item.id}/publication`, {
        method: "PATCH", headers: jsonHeaders, body: JSON.stringify({ published }), signal: AbortSignal.timeout(15000),
      });
      setNotice(published ? "Ogłoszenie zostało opublikowane." : "Ogłoszenie zostało ukryte.");
      reload();
    } catch (error) {
      setError(message(error));
    } finally {
      setWorking(false);
    }
  }

  if (editor !== undefined) return <AnnouncementForm item={editor} defaultType={type || "TENDER"}
    close={() => setEditor(undefined)} saved={() => {
      setEditor(undefined);
      setNotice("Ogłoszenie zostało zapisane.");
      if (editor === null) {
        setPage(1);
        setType("");
      }
      reload();
    }} />;

  return <>
    <div className="d-flex flex-wrap gap-3 align-items-end mb-4">
      <div>
        <label className="form-label" htmlFor="announcement-filter">Pokaż ogłoszenia</label>
        <select id="announcement-filter" className="form-select" value={type} onChange={event => {
          setType(event.target.value as AnnouncementKind | "");
          setPage(1);
        }}>
          <option value="">Wszystkie typy</option>
          <option value="TENDER">Przetargi</option>
          <option value="RENTAL">Wynajem</option>
        </select>
      </div>
      <button type="button" className="btn btn-primary" disabled={working} onClick={() => {
        setError("");
        setNotice("");
        setEditor(null);
      }}>Dodaj ogłoszenie</button>
    </div>
    {notice && <p className="alert alert-success" role="status">{notice}</p>}
    {error && <p className="alert alert-danger" role="alert">{error}</p>}
    {listError && <p className="alert alert-danger" role="alert">
      {listError}{" "}<button type="button" className="btn btn-sm btn-outline-danger" onClick={reload}>Spróbuj ponownie</button>
    </p>}
    {loading && <p role="status">Ładowanie ogłoszeń…</p>}
    {data && (data.items.length === 0 ? <p>Brak ogłoszeń na tej stronie.</p> :
      <div className="card shadow-sm table-responsive">
        <table className="table table-hover align-middle mb-0">
          <thead><tr><th scope="col">Tytuł</th><th scope="col">Typ</th><th scope="col">Termin</th><th scope="col">Status</th><th scope="col">Działania</th></tr></thead>
          <tbody>{data.items.map(item => <tr key={item.id}>
            <th className="text-break" scope="row">{item.title}</th>
            <td>{announcementKinds[item.type]}</td>
            <td>{item.deadline_at ? <time dateTime={item.deadline_at}>{formatEventDate(item.deadline_at)}</time> : "—"}</td>
            <td>{announcementStatuses[item.status]}</td>
            <td><div className="d-flex flex-wrap gap-2">
              <button type="button" className="btn btn-sm btn-outline-primary" disabled={working} onClick={() => void edit(item.id)}>Edytuj</button>
              <button type="button" className="btn btn-sm btn-outline-secondary" disabled={working} onClick={() => void publish(item)}>
                {item.status === "PUBLISHED" ? "Ukryj" : "Publikuj"}
              </button>
            </div></td>
          </tr>)}</tbody>
        </table>
      </div>
    )}
    {!loading && <AnnouncementPagination page={page} hasMore={Boolean(data?.pagination.has_more)} changePage={setPage} />}
  </>;
}

export function AdminAnnouncements() {
  const { user, loading, error } = useAuth();

  return <section className="container py-5">
    <h1 className="display-6 fw-semibold mb-4">Panel ogłoszeń</h1>
    {loading ? <p role="status">Sprawdzanie sesji…</p>
      : error ? <p className="alert alert-danger" role="alert">{error}</p>
      : !user ? <Link className="btn btn-primary" href="/login">Zaloguj się do panelu ogłoszeń</Link>
      : user.role !== "admin" ? <p className="alert alert-warning">Brak uprawnień do panelu ogłoszeń.</p>
      : <AdminAnnouncementList key={user.id} />}
  </section>;
}
