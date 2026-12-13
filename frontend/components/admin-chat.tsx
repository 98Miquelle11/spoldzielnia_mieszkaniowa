"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "./auth";
import { ApiRequestError, apiRequest, errorMessage, isSessionExpired } from "@/lib/api";
import { formatChatTime, isAdminChatPage, type AdminChatMessage } from "@/lib/chat";

export function AdminChat() {
  const { user, loading, error, reload, setUser } = useAuth();
  const [items, setItems] = useState<AdminChatMessage[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [pageError, setPageError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const request = useRef(0);
  const isAdmin = user?.role === "admin";

  const load = useCallback(async () => {
    const id = ++request.current;
    setStatus("loading");
    setPageError("");
    try {
      const data = await apiRequest<unknown>(`/api/admin/chat/messages?page=${page}&limit=20`);
      if (id !== request.current) return;
      if (!isAdminChatPage(data) || data.pagination.page !== page) {
        throw new ApiRequestError("Serwer zwrócił nieprawidłową listę wiadomości.", 0);
      }
      if (data.items.length === 0 && page > 1) { setPage(n => n - 1); return; }
      setItems(data.items);
      setHasMore(data.pagination.has_more);
      setStatus("success");
    } catch (err) {
      if (id !== request.current) return;
      setStatus("error");
      setPageError(errorMessage(err, "Nie udało się pobrać wiadomości."));
      if (isSessionExpired(err)) setUser(null);
    }
  }, [page, setUser]);

  useEffect(() => {
    if (!loading && isAdmin) void load();
    return () => { request.current += 1; };
  }, [loading, isAdmin, load]);

  async function setHidden(message: AdminChatMessage, hidden: boolean) {
    setBusy(true);
    setPageError("");
    setNotice("");
    try {
      await apiRequest(`/api/admin/chat/messages/${message.id}/visibility`, { method: "PATCH", body: JSON.stringify({ hidden }) });
      setNotice(hidden ? "Wiadomość została ukryta." : "Wiadomość została przywrócona.");
      await load();
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 404) await load();
      setPageError(errorMessage(err));
      if (isSessionExpired(err)) setUser(null);
    } finally { setBusy(false); }
  }

  if (loading) return <div className="container py-5" role="status">Sprawdzanie uprawnień…</div>;
  if (error) return <section className="container py-5">
    <h1 className="h2">Moderacja czatu</h1>
    <p role="alert">{error}</p>
    <button className="btn btn-primary" onClick={() => void reload()}>Sprawdź ponownie</button>
  </section>;
  if (!user) return <section className="container py-5">
    <h1 className="h2">Moderacja czatu</h1>
    <p>Zaloguj się na konto administratora.</p>
    <Link href="/login?returnTo=/admin/czat" className="btn btn-primary">Zaloguj się</Link>
  </section>;
  if (!isAdmin) return <section className="container py-5">
    <h1 className="h2">Brak uprawnień</h1>
    <p>Ta sekcja jest dostępna wyłącznie dla administratorów.</p>
    <Link href="/" className="btn btn-outline-primary">Wróć na stronę główną</Link>
  </section>;

  return <section className="container py-5">
    <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
      <h1 className="h2 mb-0">Moderacja czatu</h1>
      <button type="button" className="btn btn-outline-primary" disabled={busy} onClick={() => void load()}>Odśwież listę</button>
    </div>
    <p className="text-secondary">Ukryta wiadomość znika z czatu mieszkańców, ale pozostaje w historii i można ją przywrócić.</p>
    {notice && <div className="alert alert-success" role="status">{notice}</div>}
    {pageError && <div className="alert alert-danger" role="alert">{pageError}</div>}
    {status === "loading" && <p role="status">Ładowanie wiadomości…</p>}
    {status === "success" && items.length === 0 && <p>Brak wiadomości.</p>}
    {status === "success" && <nav aria-label="Strony wiadomości" className="d-flex flex-wrap align-items-center gap-3 mb-4">
      <button className="btn btn-outline-primary" disabled={busy || page === 1} onClick={() => setPage(n => n - 1)}>Poprzednia strona</button>
      <span aria-live="polite">Strona {page}</span>
      <button className="btn btn-outline-primary" disabled={busy || !hasMore} onClick={() => setPage(n => n + 1)}>Następna strona</button>
    </nav>}
    {status === "success" && items.length > 0 && <div className="d-flex flex-column gap-3">
      {items.map(message => <article key={message.id} className={`card shadow-sm${message.hidden ? " border-secondary" : ""}`}>
        <div className="card-body p-3 d-flex flex-column flex-md-row justify-content-between gap-3">
          <div className="flex-grow-1">
            <div className="d-flex flex-wrap align-items-center gap-2 small mb-1">
              <strong>{message.author_label}</strong>
              <span className="text-secondary text-break">{message.author_email}</span>
              <time className="text-secondary" dateTime={message.created_at}>{formatChatTime(message.created_at)}</time>
              <span className={`badge ${message.hidden ? "text-bg-secondary" : "text-bg-success"}`}>{message.hidden ? "Ukryta" : "Widoczna"}</span>
            </div>
            <div className="text-break" style={{ whiteSpace: "pre-wrap" }}>{message.body}</div>
          </div>
          <div className="flex-shrink-0">
            <button type="button" className={`btn btn-sm ${message.hidden ? "btn-outline-primary" : "btn-outline-danger"}`}
              disabled={busy} onClick={() => void setHidden(message, !message.hidden)}>
              {message.hidden ? "Przywróć" : "Ukryj"}
            </button>
          </div>
        </div>
      </article>)}
    </div>}
  </section>;
}
