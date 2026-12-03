"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type AnnouncementType = "TENDER" | "RENTAL";

type Announcement = {
  id: number;
  type: AnnouncementType;
  title: string;
  deadline_at: string | null;
  details_url: string;
};

const deadlineFormatter = new Intl.DateTimeFormat("pl-PL", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Europe/Warsaw",
});

export function PublicAnnouncements({
  type,
  title,
}: {
  type: AnnouncementType;
  title: string;
}) {
  const [items, setItems] = useState<Announcement[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch("/api/announcements", {
          signal: controller.signal,
          cache: "no-store",
        });

        if (!response.ok) throw new Error("Błąd pobierania ogłoszeń");

        const data = (await response.json()) as { items: Announcement[] };
        if (!controller.signal.aborted) {
          setItems(data.items.filter((item) => item.type === type));
        }
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    }

    void load();
    return () => controller.abort();
  }, [type]);

  return (
    <section className="container py-5">
      <h1 className="mb-4">{title}</h1>

      {error ? (
        <p className="alert alert-danger" role="alert">
          Nie udało się pobrać ogłoszeń. Odśwież stronę i spróbuj ponownie.
        </p>
      ) : items === null ? (
        <p role="status">Ładowanie ogłoszeń…</p>
      ) : items.length === 0 ? (
        <p>Brak opublikowanych ogłoszeń.</p>
      ) : (
        <ul className="list-group">
          {items.map((item) => (
            <li className="list-group-item" key={item.id}>
              <Link href={item.details_url}>{item.title}</Link>
              {item.deadline_at && (
                <p className="mb-0 mt-1">
                  Termin składania ofert:{" "}
                  <time dateTime={item.deadline_at}>
                    {deadlineFormatter.format(new Date(item.deadline_at))}
                  </time>
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
