"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  dateKey,
  warsawDate,
  fetchCalendar,
  type CalendarEntry,
  type CalendarCategory,
} from "@/lib/calendar";

type Filter = "all" | CalendarCategory;

const weekdays = [
  "Pon", "Wt", "Śr", "Czw", "Pt", "Sob", "Nd"
];

function currentMonth() {
  const [year, month] = warsawDate(
    new Date().toISOString()
  ).split("-").map(Number);

  return new Date(year, month - 1, 1);
}

export function PublicCalendar() {
  const [month, setMonth] = useState(currentMonth);
  const [filter, setFilter] = useState<Filter>("all");
  const [entries, setEntries] = useState<CalendarEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  const year = month.getFullYear();
  const monthNumber = month.getMonth();

  const from = dateKey(year, monthNumber, 1);

  const next = new Date(year, monthNumber + 1, 1);

  const to = dateKey(
    next.getFullYear(),
    next.getMonth(),
    1
  );

  const today = warsawDate(new Date().toISOString());

  const daysInMonth = new Date(
    year, monthNumber + 1, 0
  ).getDate();

  const offset = (
    new Date(year, monthNumber, 1).getDay() + 6
  ) % 7;

  const cellCount = Math.ceil(
    (offset + daysInMonth) / 7
  ) * 7;

  const cells = Array.from(
    { length: cellCount },
    (_, index) => {
      const day = index - offset + 1;
      return day >= 1 && day <= daysInMonth
        ? day
        : null;
    }
  );

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError("");
    setEntries([]);

    fetchCalendar(from, to, controller.signal)
      .then(data => {
        if (!controller.signal.aborted) {
          setEntries(data);
        }
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Nie udało się pobrać kalendarza."
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [from, to, refresh]);

  useEffect(() => {
    function reload() {
      setRefresh(value => value + 1);
    }

    window.addEventListener("focus", reload);

    return () => {
      window.removeEventListener("focus", reload);
    };
  }, []);

  function changeMonth(direction: number) {
    setMonth(previous =>
      new Date(
        previous.getFullYear(),
        previous.getMonth() + direction,
        1
      )
    );
  }

  const visibleEntries = entries.filter(entry =>
    filter === "all" || entry.category === filter
  );

  function entriesForDay(day: number) {
    const date = dateKey(year, monthNumber, day);

    return visibleEntries.filter(entry =>
      warsawDate(entry.starts_at) <= date &&
      warsawDate(entry.ends_at) >= date
    );
  }

  return (
    <section className="container py-5">

      <nav aria-label="Okruszki">
        <ol className="breadcrumb small">
          <li className="breadcrumb-item">
            <Link href="/">Strona główna</Link>
          </li>
          <li
            className="breadcrumb-item active"
            aria-current="page"
          >
            Kalendarz
          </li>
        </ol>
      </nav>

      <header className="placeholder-card p-4 mb-4">
        <h1 className="display-6 fw-semibold">
          Kalendarz
        </h1>
        <p className="lead text-secondary mb-0">
          Imprezy kulturalne i ważne terminy
          spółdzielni mieszkaniowej.
        </p>
      </header>

      <div className="card shadow-sm">
        <div className="card-body p-3 p-md-4">

          <div className="d-flex flex-wrap
            align-items-center justify-content-between
            gap-3 mb-4">

            <button
              type="button"
              className="btn btn-outline-primary"
              onClick={() => changeMonth(-1)}
            >
              ← Poprzedni
            </button>

            <h2 className="h4 text-capitalize mb-0"
              aria-live="polite">
              {month.toLocaleDateString("pl-PL", {
                month: "long",
                year: "numeric",
              })}
            </h2>

            <button
              type="button"
              className="btn btn-outline-primary"
              onClick={() => changeMonth(1)}
            >
              Następny →
            </button>
          </div>

          <div className="d-flex flex-wrap gap-2 mb-4">

            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => {
                setMonth(currentMonth());
                setRefresh(value => value + 1);
              }}
            >
              Dzisiaj
            </button>

            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => setRefresh(value => value + 1)}
              disabled={loading}
            >
              Odśwież
            </button>

            <div>
              <label
                htmlFor="calendar-filter"
                className="visually-hidden"
              >
                Kategoria wydarzeń
              </label>

              <select
                id="calendar-filter"
                className="form-select"
                value={filter}
                onChange={event =>
                  setFilter(event.target.value as Filter)
                }
              >
                <option value="all">
                  Wszystkie kategorie
                </option>
                <option value="culture">
                  Imprezy kulturalne
                </option>
                <option value="important">
                  Terminy przetargów
                </option>
              </select>
            </div>

          </div>

          <div className="d-flex flex-wrap gap-3 mb-3">
            <span className="badge text-bg-success">
              Imprezy kulturalne
            </span>
            <span className="badge text-bg-danger">
              Terminy przetargów
            </span>
          </div>

          {loading && (
            <p role="status">Pobieranie wydarzeń...</p>
          )}

          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}

          {!loading && !error &&
            visibleEntries.length === 0 && (
              <div className="alert alert-light">
                Brak wydarzeń w wybranym miesiącu
                i kategorii.
              </div>
          )}

          <div className="calendar-scroll">
            <div className="calendar-grid">

              {weekdays.map(day => (
                <div
                  key={day}
                  className="calendar-weekday"
                >
                  {day}
                </div>
              ))}

              {cells.map((day, index) => (
                <div
                  key={index}
                  className={[
                    "calendar-day",
                    day === null
                      ? "calendar-empty"
                      : "",
                    day !== null &&
                    dateKey(year, monthNumber, day) === today
                      ? "calendar-today"
                      : "",
                  ].join(" ")}
                >

                  {day !== null && (
                    <>
                      <span className="calendar-day-number">
                        {day}
                      </span>

                      {entriesForDay(day).map(entry => (
                        <Link
                          key={entry.id}
                          href={entry.href}
                          title={entry.title}
                          className={
                            `calendar-entry ${
                              entry.category === "culture"
                                ? "calendar-culture"
                                : "calendar-important"
                            }`
                          }
                        >
                          {entry.title}
                        </Link>
                      ))}
                    </>
                  )}

                </div>
              ))}

            </div>
          </div>

        </div>
      </div>
    </section>
  );
}