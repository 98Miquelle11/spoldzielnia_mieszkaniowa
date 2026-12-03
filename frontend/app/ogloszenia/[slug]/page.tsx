"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";

type Announcement = {
  id: number;
  type: "TENDER" | "RENTAL";
  title: string;
  slug: string;
  content: string;
  deadline_at: string | null;
  premises_description?: string;
  contact_info?: string;
};

type Result =
  | { state: "loading" }
  | { state: "success"; announcement: Announcement }
  | { state: "error"; message: string };

function isAnnouncement(value: unknown): value is Announcement {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === "number" && Number.isSafeInteger(item.id) && item.id > 0 &&
    (item.type === "TENDER" || item.type === "RENTAL") &&
    ["title", "slug", "content"].every(key => typeof item[key] === "string") &&
    (item.deadline_at === null ||
      (typeof item.deadline_at === "string" && Number.isFinite(Date.parse(item.deadline_at)))) &&
    (item.premises_description === undefined || typeof item.premises_description === "string") &&
    (item.contact_info === undefined || typeof item.contact_info === "string");
}

function formatDeadline(value: string): string {
  return new Intl.DateTimeFormat("pl-PL", {
    dateStyle: "long",
    timeZone: "Europe/Warsaw",
  }).format(new Date(value));
}

export default function AnnouncementPage({ params }: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const [result, setResult] = useState<Result>({ state: "loading" });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setResult({ state: "loading" });
    void fetch(`/api/announcements/${encodeURIComponent(slug)}`, {
      cache: "no-store",
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]),
    }).then(async response => {
      if (response.status === 404) throw new Error("Nie znaleziono opublikowanego ogłoszenia.");
      if (!response.ok) throw new Error("Nie udało się pobrać ogłoszenia.");
      let data: unknown;
      try {
        data = await response.json();
      } catch {
        throw new Error("Serwer zwrócił nieprawidłowe dane ogłoszenia.");
      }
      if (!isAnnouncement(data)) throw new Error("Serwer zwrócił nieprawidłowe dane ogłoszenia.");
      if (!controller.signal.aborted) setResult({ state: "success", announcement: data });
    }).catch(error => {
      if (!controller.signal.aborted) {
        setResult({
          state: "error",
          message: error instanceof Error ? error.message : "Nie udało się pobrać ogłoszenia.",
        });
      }
    });
    return () => controller.abort();
  }, [slug, retry]);

  return <section className="container py-5">
    <Link href="/" className="btn btn-outline-primary mb-4">Strona główna</Link>
    {result.state === "loading" ? <p role="status">Ładowanie ogłoszenia…</p>
      : result.state === "error" ? <div role="alert" className="alert alert-danger">
        <p>{result.message}</p>
        <button className="btn btn-outline-primary" onClick={() => setRetry(value => value + 1)}>Spróbuj ponownie</button>
      </div>
      : <article className="card shadow-sm"><div className="card-body p-4 p-md-5">
        <p className="text-uppercase text-secondary small">{result.announcement.type === "TENDER" ? "Przetarg" : "Wynajem"}</p>
        <h1 className="h2 text-break">{result.announcement.title}</h1>
        {result.announcement.deadline_at && <p><strong>Termin składania ofert:</strong> {formatDeadline(result.announcement.deadline_at)}</p>}
        <p className="text-break" style={{ whiteSpace: "pre-wrap" }}>{result.announcement.content}</p>
        {result.announcement.premises_description && <p className="text-break"><strong>Opis lokalu:</strong> {result.announcement.premises_description}</p>}
        {result.announcement.contact_info && <p className="text-break"><strong>Kontakt:</strong> {result.announcement.contact_info}</p>}
      </div></article>}
  </section>;
}
