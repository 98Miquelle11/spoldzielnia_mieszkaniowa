import type { CulturalEvent } from "./events";

export type CalendarCategory = "culture" | "important";

export type CalendarEntry = {
  id: string;
  category: CalendarCategory;
  title: string;
  starts_at: string;
  ends_at: string;
  href: string;
};

type ApiPage<T> = {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    has_more: boolean;
  };
};

async function fetchAllPages<T>(
  path: string,
  signal: AbortSignal
): Promise<T[]> {
  const items: T[] = [];
  let page = 1;

  while (true) {
    const response = await fetch(
      `${path}&page=${page}&limit=50`,
      {
        cache: "no-store",
        signal,
      }
    );

    if (!response.ok) {
      throw new Error(
        "Nie udało się pobrać danych kalendarza."
      );
    }

    const data: ApiPage<T> = await response.json();

    items.push(...data.items);

    if (!data.pagination.has_more) {
      break;
    }

    page++;
  }

  return items;
}

export function dateKey(
  year: number,
  month: number,
  day: number
): string {
  return [
    String(year),
    String(month + 1).padStart(2, "0"),
    String(day).padStart(2, "0"),
  ].join("-");
}

export function warsawDate(value: string): string {
  const parts = new Intl.DateTimeFormat("pl-PL", {
    timeZone: "Europe/Warsaw",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(value));

  const get = (type: string) =>
    parts.find(part => part.type === type)?.value;

  return `${get("year")}-${get("month")}-${get("day")}`;
}

export async function fetchCalendar(
  from: string,
  to: string,
  signal: AbortSignal
): Promise<CalendarEntry[]> {
  const [upcoming, past, deadlines] = await Promise.all([
    fetchAllPages<CulturalEvent>(
      "/api/events?period=upcoming",
      signal
    ),
    fetchAllPages<CulturalEvent>(
      "/api/events?period=past",
      signal
    ),
    fetchAllPages<CalendarEntry>(
      `/api/calendar/announcement-deadlines?from=${from}&to=${to}`,
      signal
    ),
  ]);

  const uniqueEvents = new Map<number, CulturalEvent>();

  for (const event of [...upcoming, ...past]) {
    if (event.is_published) {
      uniqueEvents.set(event.id, event);
    }
  }

  const events: CalendarEntry[] = Array.from(
    uniqueEvents.values()
  ).map(event => ({
    id: `event:${event.id}`,
    category: "culture",
    title: event.title,
    starts_at: event.starts_at,
    ends_at: event.ends_at,
    href: `/imprezy/${event.id}`,
  }));

  return [...events, ...deadlines]
    .filter(entry =>
      warsawDate(entry.starts_at) < to &&
      warsawDate(entry.ends_at) >= from
    )
    .sort((a, b) =>
      Date.parse(a.starts_at) - Date.parse(b.starts_at)
    );
}