"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatEventDate } from "@/lib/events";
import { useAuth } from "./auth";

type Message = {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  created_at: string;
  handled_at: string | null;
  status: "new" | "handled";
};
type Page = { items: Message[]; pagination: { has_more: boolean } };

const api = "/api/admin/messages";
const labels = { new: "Nowa", handled: "Obsłużona" };

async function messagesRequest(path: string, init: RequestInit = {}) {
  const response = await fetch(api + path, { ...init, cache: "no-store" });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.error ?? "Nie udało się wykonać operacji.");
  }
  return response;
}

function useMessages<T>(path: string) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ path: string; revision: number; data?: T; error?: string }>();

  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]);
    messagesRequest(path, { signal }).then(response => response.json())
      .then(data => { if (!controller.signal.aborted) setResult({ path, revision, data }); })
      .catch(error => {
        if (!controller.signal.aborted) setResult({ path, revision, error: getErrorMessage(error) });
      });
    return () => controller.abort();
  }, [path, revision]);

  const current = result?.path === path && result.revision === revision ? result : undefined;
  return { data: current?.data, error: current?.error, loading: !current, reload: () => setRevision(value => value + 1) };
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Nie udało się połączyć z serwerem.";
}

function LoadError({ error, retry }: { error: string; retry: () => void }) {
  return <div className="alert alert-danger" role="alert">
    {error}{" "}<button type="button" className="btn btn-sm btn-outline-danger" onClick={retry}>Spróbuj ponownie</button>
  </div>;
}

function MessageDetail({ id, back }: { id: number; back: () => void }) {
  const { data, error, loading, reload } = useMessages<Message>(`/${id}`);
  const [working, setWorking] = useState(false);
  const [saveError, setSaveError] = useState("");

  async function markHandled() {
    setWorking(true);
    setSaveError("");
    try {
      await messagesRequest(`/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "handled" }),
        signal: AbortSignal.timeout(15000),
      });
      reload();
    } catch (error) {
      setSaveError(getErrorMessage(error));
    } finally {
      setWorking(false);
    }
  }

  return <>
    <button className="btn btn-outline-secondary mb-3" type="button" disabled={working} onClick={back}>Wróć do skrzynki</button>
    {loading && <p role="status">Wczytywanie wiadomości…</p>}
    {error && <LoadError error={error} retry={reload} />}
    {data && <article className="card shadow-sm">
      <div className="card-body p-4">
        <h2 className="h4 text-break">{data.subject}</h2>
        <dl className="row">
          <dt className="col-sm-3">Nadawca</dt><dd className="col-sm-9 text-break">{data.name} ({data.email})</dd>
          <dt className="col-sm-3">Otrzymano</dt><dd className="col-sm-9"><time dateTime={data.created_at}>{formatEventDate(data.created_at)}</time></dd>
          <dt className="col-sm-3">Status</dt><dd className="col-sm-9">{labels[data.status]}</dd>
          {data.handled_at && <>
            <dt className="col-sm-3">Obsłużono</dt><dd className="col-sm-9"><time dateTime={data.handled_at}>{formatEventDate(data.handled_at)}</time></dd>
          </>}
        </dl>
        <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{data.message}</p>
        {saveError && <p className="alert alert-danger" role="alert">{saveError}</p>}
        {data.status === "new" && <button className="btn btn-primary" type="button" disabled={working} onClick={() => void markHandled()}>
          {working ? "Zapisywanie…" : "Oznacz jako obsłużoną"}
        </button>}
      </div>
    </article>}
  </>;
}

function Inbox() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("all");
  const [selectedID, setSelectedID] = useState<number>();
  const { data, error, loading, reload } = useMessages<Page>(`?page=${page}&status=${status}`);

  if (selectedID !== undefined) return <MessageDetail id={selectedID} back={() => {
    setSelectedID(undefined);
    reload();
  }} />;

  return <>
    <div className="mb-3">
      <label className="form-label" htmlFor="inbox-status">Status wiadomości</label>
      <select className="form-select w-auto" id="inbox-status" value={status} onChange={event => {
        setStatus(event.target.value);
        setPage(1);
      }}>
        <option value="all">Wszystkie</option>
        <option value="new">Nowe</option>
        <option value="handled">Obsłużone</option>
      </select>
    </div>
    {loading && <p role="status">Wczytywanie skrzynki…</p>}
    {error && <LoadError error={error} retry={reload} />}
    {data && (data.items.length === 0 ? <p>Brak wiadomości na tej stronie.</p> :
      <div className="card table-responsive">
        <table className="table table-hover align-middle mb-0">
          <thead><tr><th scope="col">Temat</th><th scope="col">Nadawca</th><th scope="col">Otrzymano</th><th scope="col">Status</th></tr></thead>
          <tbody>{data.items.map(item => <tr key={item.id}>
            <th scope="row"><button className="btn btn-link text-start p-0 text-break" type="button" onClick={() => setSelectedID(item.id)}>{item.subject}</button></th>
            <td className="text-break">{item.name}</td>
            <td><time dateTime={item.created_at}>{formatEventDate(item.created_at)}</time></td>
            <td>{labels[item.status]}</td>
          </tr>)}</tbody>
        </table>
      </div>)}
    {!loading && (page > 1 || data?.pagination.has_more) && <nav aria-label="Strony wiadomości" className="d-flex align-items-center gap-3 mt-3">
      <button type="button" className="btn btn-outline-secondary" disabled={page === 1} onClick={() => setPage(current => current - 1)}>Poprzednia</button>
      <span>Strona {page}</span>
      <button type="button" className="btn btn-outline-secondary" disabled={!data?.pagination.has_more} onClick={() => setPage(current => current + 1)}>Następna</button>
    </nav>}
  </>;
}

export function AdminMessages() {
  const { user, loading, error } = useAuth();
  return <section className="container py-5">
    <h1 className="display-6 fw-semibold mb-4">Wiadomości kontaktowe</h1>
    {loading ? <p role="status">Sprawdzanie sesji…</p>
      : error ? <p className="alert alert-danger" role="alert">{error}</p>
      : !user ? <Link className="btn btn-primary" href="/login">Zaloguj się do skrzynki</Link>
      : user.role !== "admin" ? <p className="alert alert-warning">Brak uprawnień do skrzynki.</p>
      : <Inbox key={user.id} />}
  </section>;
}
