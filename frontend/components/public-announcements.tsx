"use client";

import Link from "next/link";
import { useState } from "react";
import type { AnnouncementKind, PublicAnnouncement } from "@/lib/announcements";
import { formatEventDate } from "@/lib/events";
import { AnnouncementPagination, useAnnouncementPage } from "./announcement-pagination";

export function PublicAnnouncements({ type, title }: { type: AnnouncementKind; title: string }) {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useAnnouncementPage<PublicAnnouncement>("/api/announcements", page, type);

  return <section className="container py-5">
    <h1 className="display-6 fw-semibold mb-4">{title}</h1>
    {loading && <p role="status">Ładowanie ogłoszeń…</p>}
    {error && <div className="alert alert-danger" role="alert">
      {error}{" "}<button type="button" className="btn btn-sm btn-outline-danger" onClick={reload}>Spróbuj ponownie</button>
    </div>}
    {data && (data.items.length === 0 ? <p>Brak opublikowanych ogłoszeń.</p> :
      <ul className="list-group">
        {data.items.map(item => <li className="list-group-item p-3" key={item.id}>
          <Link className="fw-semibold text-break" href={item.details_url}>{item.title}</Link>
          {item.deadline_at && <p className="mb-0 mt-1">
            Termin składania ofert: <time dateTime={item.deadline_at}>{formatEventDate(item.deadline_at)}</time>
          </p>}
        </li>)}
      </ul>
    )}
    {!loading && <AnnouncementPagination page={page} hasMore={Boolean(data?.pagination.has_more)} changePage={setPage} />}
  </section>;
}
