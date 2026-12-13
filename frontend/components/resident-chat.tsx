"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useAuth } from "./auth";
import { ApiRequestError, apiRequest, errorMessage, isSessionExpired } from "@/lib/api";
import {
  CHAT_MAX_BODY, formatChatTime, isChatItem, isChatList, mergeMessages, type ChatList, type ChatMessage,
} from "@/lib/chat";

const POLL_MS = 5000;
const PAGE = 50;
const NEAR_BOTTOM_PX = 80;

async function loadChat(query: URLSearchParams, signal?: AbortSignal): Promise<ChatList> {
  const data = await apiRequest<unknown>(`/api/chat/messages?${query}`, { signal });
  if (!isChatList(data)) throw new ApiRequestError("Serwer zwrócił nieprawidłowe dane czatu.", 0);
  return data;
}

export function ResidentChat() {
  const { user, loading, error, reload, setUser } = useAuth();
  if (loading) return <div className="container py-5" role="status">Sprawdzanie uprawnień…</div>;
  if (error) return <section className="container py-5">
    <h1 className="h2">Czat mieszkańców</h1>
    <p role="alert">{error}</p>
    <button className="btn btn-primary" onClick={() => void reload()}>Sprawdź ponownie</button>
  </section>;
  if (!user) return <section className="container py-5">
    <h1 className="h2">Czat mieszkańców</h1>
    <p>Czat jest dostępny tylko dla zalogowanych mieszkańców.</p>
    <Link href="/login?returnTo=/czat" className="btn btn-primary">Zaloguj się</Link>
  </section>;
  return <ChatRoom onSessionExpired={() => setUser(null)} />;
}

function ChatRoom({ onSessionExpired }: { onSessionExpired: () => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [hasOlder, setHasOlder] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [olderError, setOlderError] = useState("");
  const [pollError, setPollError] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  const messagesRef = useRef<ChatMessage[]>([]);
  const listRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  const keepOffset = useRef<number | null>(null);
  const expired = useRef(onSessionExpired);
  expired.current = onSessionExpired;

  useEffect(() => { messagesRef.current = messages; }, [messages]);

  // Przewijanie: do dołu przy nowych wiadomościach (gdy czytelnik jest na dole) lub zachowanie pozycji po dociągnięciu historii.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    if (keepOffset.current !== null) {
      list.scrollTop = list.scrollHeight - keepOffset.current;
      keepOffset.current = null;
    } else if (stickToBottom.current) {
      list.scrollTop = list.scrollHeight;
    }
  }, [messages]);

  const nearBottom = () => {
    const list = listRef.current;
    return !list || list.scrollHeight - list.scrollTop - list.clientHeight < NEAR_BOTTOM_PX;
  };

  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");
    loadChat(new URLSearchParams({ limit: String(PAGE) }), controller.signal).then(data => {
      if (controller.signal.aborted) return;
      stickToBottom.current = true;
      setMessages(mergeMessages([], data.items));
      setHasOlder(data.has_more);
      setStatus("ready");
    }).catch(err => {
      if (controller.signal.aborted) return;
      if (isSessionExpired(err)) { expired.current(); return; }
      setLoadError(errorMessage(err, "Nie udało się wczytać czatu."));
      setStatus("error");
    });
    return () => controller.abort();
  }, [attempt]);

  // Odświeżanie co kilka sekund (tylko gdy karta jest widoczna). Odpowiedź niesie też id ukrytych wiadomości.
  useEffect(() => {
    if (status !== "ready") return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const controller = new AbortController();

    async function poll() {
      let delay = POLL_MS;
      if (document.visibilityState === "visible") {
        const current = messagesRef.current;
        const query = new URLSearchParams({ limit: "100" });
        if (current.length > 0) {
          query.set("after_id", String(current[current.length - 1].id));
          query.set("min_id", String(current[0].id));
        }
        try {
          const data = await loadChat(query, controller.signal);
          if (stopped) return;
          if (data.items.length > 0 || data.hidden_ids.length > 0) {
            stickToBottom.current = nearBottom();
            setMessages(prev => mergeMessages(prev, data.items, data.hidden_ids));
          }
          setPollError("");
          if (data.has_more) delay = 300;
        } catch (err) {
          if (stopped) return;
          if (isSessionExpired(err)) { expired.current(); return; }
          setPollError("Nie można odświeżyć czatu. Próbuję ponownie…");
        }
      }
      if (!stopped) timer = setTimeout(poll, delay);
    }
    timer = setTimeout(poll, POLL_MS);
    return () => { stopped = true; clearTimeout(timer); controller.abort(); };
  }, [status]);

  async function loadOlder() {
    const first = messagesRef.current[0];
    if (!first || loadingOlder) return;
    setLoadingOlder(true);
    setOlderError("");
    try {
      const data = await loadChat(new URLSearchParams({ before_id: String(first.id), limit: String(PAGE) }));
      const list = listRef.current;
      keepOffset.current = list ? list.scrollHeight - list.scrollTop : null;
      stickToBottom.current = false;
      setMessages(prev => mergeMessages(prev, data.items));
      setHasOlder(data.has_more);
    } catch (err) {
      if (isSessionExpired(err)) { expired.current(); return; }
      setOlderError(errorMessage(err, "Nie udało się wczytać starszych wiadomości."));
    } finally { setLoadingOlder(false); }
  }

  const length = Array.from(text.trim()).length;
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = text.trim();
    if (!body || sending || length > CHAT_MAX_BODY) return;
    setSending(true);
    setSendError("");
    try {
      const data = await apiRequest<unknown>("/api/chat/messages", { method: "POST", body: JSON.stringify({ body }) });
      if (!isChatItem(data)) throw new ApiRequestError("Serwer zwrócił nieprawidłową odpowiedź.", 0);
      stickToBottom.current = true;
      setMessages(prev => mergeMessages(prev, [data.item]));
      setText("");
    } catch (err) {
      if (isSessionExpired(err)) { expired.current(); return; }
      setSendError(errorMessage(err, "Nie udało się wysłać wiadomości."));
    } finally { setSending(false); }
  }

  function submitOnShortcut(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) event.currentTarget.form?.requestSubmit();
  }

  return <section className="container py-5">
    <h1 className="h2">Czat mieszkańców</h1>
    <p className="text-secondary">Wiadomości są zapisywane, a autor jest widoczny jako numer mieszkańca. Administrator może ukryć wiadomość naruszającą regulamin.</p>

    {status === "loading" && <p role="status">Ładowanie wiadomości…</p>}
    {status === "error" && <div role="alert" className="alert alert-danger">
      <p>{loadError}</p>
      <button className="btn btn-outline-primary" onClick={() => setAttempt(n => n + 1)}>Spróbuj ponownie</button>
    </div>}
    {pollError && <div className="alert alert-warning" role="status">{pollError}</div>}

    {status === "ready" && <>
      {hasOlder && <div className="mb-2">
        <button type="button" className="btn btn-outline-secondary btn-sm" disabled={loadingOlder} onClick={() => void loadOlder()}>
          {loadingOlder ? "Ładowanie…" : "Pokaż starsze wiadomości"}
        </button>
        {olderError && <span className="text-danger small ms-2" role="alert">{olderError}</span>}
      </div>}
      <div ref={listRef} className="border rounded p-3 mb-3" style={{ maxHeight: "60vh", overflowY: "auto" }}>
        {messages.length === 0 && <p className="mb-0" role="status">Brak wiadomości. Napisz pierwszą.</p>}
        <ul className="list-unstyled mb-0" role="log" aria-live="polite" aria-label="Wiadomości czatu">
          {messages.map(message => <li key={message.id} className="mb-2">
            <article className={`card ${message.mine ? "border-primary" : ""}`}><div className="card-body py-2 px-3">
              <div className="d-flex flex-wrap align-items-center gap-2 small text-secondary mb-1">
                <strong className="text-body">{message.mine ? `${message.author_label} (Ty)` : message.author_label}</strong>
                {message.author_role === "admin" && <span className="badge text-bg-dark">Administrator</span>}
                <time dateTime={message.created_at}>{formatChatTime(message.created_at)}</time>
              </div>
              <div className="text-break" style={{ whiteSpace: "pre-wrap" }}>{message.body}</div>
            </div></article>
          </li>)}
        </ul>
      </div>

      <form onSubmit={send} noValidate>
        <label htmlFor="chat-body" className="form-label">Wiadomość</label>
        <textarea id="chat-body" className={`form-control${length > CHAT_MAX_BODY ? " is-invalid" : ""}`} rows={3}
          value={text} disabled={sending} onChange={e => setText(e.target.value)} onKeyDown={submitOnShortcut}
          aria-describedby="chat-hint" />
        <div id="chat-hint" className={`form-text${length > CHAT_MAX_BODY ? " text-danger" : ""}`}>
          {length}/{CHAT_MAX_BODY} znaków. Ctrl+Enter wysyła wiadomość.
        </div>
        {sendError && <div className="alert alert-danger mt-2" role="alert">{sendError}</div>}
        <button type="submit" className="btn btn-primary mt-2" disabled={sending || length === 0 || length > CHAT_MAX_BODY}>
          {sending ? "Wysyłanie…" : "Wyślij wiadomość"}
        </button>
      </form>
    </>}
  </section>;
}
