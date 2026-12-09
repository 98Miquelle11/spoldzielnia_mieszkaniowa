"use client";

import { useEffect, useState } from "react";
import { fetchAnnouncements, type AnnouncementsPage } from "@/lib/announcements";

export function useAnnouncementPage<T>(path: string, page: number, type: string, filters: Record<string, string> = {}) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: AnnouncementsPage<T>; error?: string }>();
  const query = new URLSearchParams({ page: String(page) });
  if (type) query.set("type", type);
  for (const [name, value] of Object.entries(filters)) {
    if (value) query.set(name, value);
  }
  const url = `${path}?${query}`;
  const key = `${url}:${revision}`;

  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]);
    fetchAnnouncements<AnnouncementsPage<T>>(url, { signal })
      .then(data => { if (!controller.signal.aborted) setResult({ key, data }); })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ key, error: "Nie udało się pobrać ogłoszeń." });
      });
    return () => controller.abort();
  }, [url, key]);

  return {
    data: result?.key === key ? result.data : undefined,
    error: result?.key === key ? result.error : undefined,
    loading: result?.key !== key,
    reload: () => setRevision(value => value + 1),
  };
}

export function AnnouncementPagination({ page, hasMore, changePage }: {
  page: number; hasMore: boolean; changePage: (page: number) => void;
}) {
  if (page === 1 && !hasMore) return null;
  return <nav className="d-flex flex-wrap align-items-center gap-3 mt-4" aria-label="Strony ogłoszeń">
    <button className="btn btn-outline-secondary" type="button" disabled={page === 1} onClick={() => changePage(page - 1)}>Poprzednia</button>
    <span>Strona {page}</span>
    <button className="btn btn-outline-secondary" type="button" disabled={!hasMore} onClick={() => changePage(page + 1)}>Następna</button>
  </nav>;
}
