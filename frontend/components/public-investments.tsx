"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiRequestError, apiRequest, errorMessage } from "@/lib/api";
import {
  formatBudget, formatPeriod, investmentBadges, investmentStatuses, isInvestmentDetails, isInvestmentPage,
  type InvestmentDetails, type InvestmentPage, type InvestmentStatus, type StatusFilter,
} from "@/lib/investments";

type Result<T> = { state: "loading" } | { state: "success"; data: T } | { state: "error"; message: string; status: number };

export function ProgressBar({ value, title }: { value: number; title: string }) {
  return <div className="d-flex align-items-center gap-2">
    <div className="progress flex-grow-1" role="progressbar" aria-label={`Postęp: ${title}`}
      aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className="progress-bar" style={{ width: `${value}%` }} />
    </div>
    <span className="small text-nowrap">{value}%</span>
  </div>;
}

export function StatusBadge({ status }: { status: InvestmentStatus }) {
  return <span className={`badge ${investmentBadges[status]}`}>{investmentStatuses[status]}</span>;
}

const filters = [["ALL", "Wszystkie"], ...Object.entries(investmentStatuses)] as [StatusFilter, string][];

export function PublicInvestments({ status }: { status: StatusFilter | null }) {
  const [result, setResult] = useState<Result<InvestmentPage>>({ state: "loading" });
  const [retry, setRetry] = useState(0);
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!status) return;
    const controller = new AbortController();
    setResult({ state: "loading" });
    const query = new URLSearchParams({ page: String(page), limit: "12" });
    if (status !== "ALL") query.set("status", status);
    apiRequest<unknown>(`/api/investments?${query}`, { signal: controller.signal }).then(data => {
      if (!isInvestmentPage(data) || data.pagination.page !== page) {
        throw new ApiRequestError("Serwer zwrócił nieprawidłową listę inwestycji.", 0);
      }
      if (!controller.signal.aborted) setResult({ state: "success", data });
    }).catch(error => {
      if (!controller.signal.aborted) {
        setResult({ state: "error", message: errorMessage(error, "Nie udało się pobrać inwestycji."), status: error?.status ?? 0 });
      }
    });
    return () => controller.abort();
  }, [status, page, retry]);

  return <section className="container py-5">
    <h1 className="h2">Inwestycje</h1>
    <nav aria-label="Filtr inwestycji" className="nav nav-pills gap-2 my-4">
      {filters.map(([value, label]) => <Link key={value} className={`nav-link${status === value ? " active" : ""}`}
        aria-current={status === value ? "page" : undefined}
        href={value === "ALL" ? "/inwestycje" : `/inwestycje?status=${value}`}>{label}</Link>)}
    </nav>
    {!status ? <p className="alert alert-danger" role="alert">Nieznany filtr statusu. Wybierz jedną z opcji powyżej.</p>
      : result.state === "loading" ? <p role="status">Ładowanie inwestycji…</p>
      : result.state === "error" ? <div role="alert" className="alert alert-danger">
        <p>{result.message}</p>
        <button className="btn btn-outline-primary" onClick={() => setRetry(n => n + 1)}>Spróbuj ponownie</button>
      </div>
      : <>
        {result.data.items.length === 0 && <p role="status">Brak inwestycji w tej kategorii.</p>}
        <div className="row g-4">{result.data.items.map(item => <div className="col-12 col-md-6 col-xl-4" key={item.id}>
          <article className="card h-100 shadow-sm"><div className="card-body d-flex flex-column gap-3">
            <div className="d-flex flex-wrap align-items-start justify-content-between gap-2">
              <h2 className="h5 mb-0 text-break">{item.title}</h2>
              <StatusBadge status={item.status} />
            </div>
            <ProgressBar value={item.progress} title={item.title} />
            <p className="small text-secondary mb-0">{formatPeriod(item.start_date, item.end_date)}</p>
            <Link className="btn btn-outline-primary mt-auto align-self-start" href={`/inwestycje/${item.id}`}>
              Szczegóły<span className="visually-hidden">: {item.title}</span>
            </Link>
          </div></article>
        </div>)}</div>
        <nav aria-label="Strony inwestycji" className="d-flex align-items-center gap-3 mt-4">
          <button className="btn btn-outline-primary" disabled={page === 1} onClick={() => setPage(n => n - 1)}>Poprzednia strona</button>
          <span aria-live="polite">Strona {page}</span>
          <button className="btn btn-primary" disabled={!result.data.pagination.has_more} onClick={() => setPage(n => n + 1)}>Następna strona</button>
        </nav>
      </>}
  </section>;
}

export function PublicInvestmentDetails({ id }: { id: string }) {
  const [result, setResult] = useState<Result<InvestmentDetails>>({ state: "loading" });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setResult({ state: "loading" });
    if (!/^\d+$/.test(id) || !Number.isSafeInteger(Number(id)) || Number(id) <= 0) {
      setResult({ state: "error", message: "Nieprawidłowy identyfikator inwestycji.", status: 400 });
      return;
    }
    apiRequest<unknown>(`/api/investments/${id}`, { signal: controller.signal }).then(data => {
      if (!isInvestmentDetails(data)) throw new ApiRequestError("Serwer zwrócił nieprawidłowe dane inwestycji.", 0);
      if (!controller.signal.aborted) setResult({ state: "success", data });
    }).catch(error => {
      if (!controller.signal.aborted) {
        setResult({ state: "error", message: errorMessage(error, "Nie udało się pobrać inwestycji."), status: error?.status ?? 0 });
      }
    });
    return () => controller.abort();
  }, [id, retry]);

  const unavailable = result.state === "error" && (result.status === 404 || result.status === 400);
  return <section className="container py-5">
    <Link href="/inwestycje" className="btn btn-outline-primary mb-4">Wróć do inwestycji</Link>
    {result.state === "loading" ? <p role="status">Ładowanie inwestycji…</p>
      : result.state === "error" ? (unavailable
        ? <><h1 className="h2">Inwestycja niedostępna</h1><p role="alert">Ta inwestycja nie istnieje albo nie jest jeszcze opublikowana.</p></>
        : <><h1 className="h2">Nie udało się wczytać inwestycji</h1><p role="alert">{result.message}</p>
          <button className="btn btn-primary" onClick={() => setRetry(n => n + 1)}>Spróbuj ponownie</button></>)
      : <article className="card shadow-sm"><div className="card-body p-4 p-md-5">
        <div className="d-flex flex-wrap align-items-start justify-content-between gap-2 mb-3">
          <h1 className="h2 text-break mb-0">{result.data.title}</h1>
          <StatusBadge status={result.data.status} />
        </div>
        <div className="mb-4"><ProgressBar value={result.data.progress} title={result.data.title} /></div>
        <dl className="row mb-4">
          <dt className="col-sm-3">Termin</dt><dd className="col-sm-9">{formatPeriod(result.data.start_date, result.data.end_date)}</dd>
          {result.data.budget !== null && <><dt className="col-sm-3">Budżet</dt><dd className="col-sm-9">{formatBudget(result.data.budget)}</dd></>}
          {result.data.contractor && <><dt className="col-sm-3">Wykonawca</dt><dd className="col-sm-9 text-break">{result.data.contractor}</dd></>}
        </dl>
        <p className="text-break" style={{ whiteSpace: "pre-wrap" }}>{result.data.description}</p>
        {result.data.gallery_urls.length > 0 && <>
          <h2 className="h5 mt-4">Galeria</h2>
          <div className="row g-3">{result.data.gallery_urls.map((url, index) => <div className="col-6 col-md-4" key={`${index}-${url}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- adresy zdjęć pochodzą od administratora, z dowolnych hostów */}
            <img src={url} alt={`${result.data.title}: zdjęcie ${index + 1}`} className="img-fluid rounded"
              loading="lazy" referrerPolicy="no-referrer" />
          </div>)}</div>
        </>}
      </div></article>}
  </section>;
}
