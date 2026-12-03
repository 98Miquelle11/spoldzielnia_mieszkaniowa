"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./auth";
import {
  getRequests,
  statusLabels,
  statusClasses,
  type ResidentRequest,
} from "@/lib/requests";

export function ResidentRequests() {
  const { user, loading } = useAuth();

  const [requests, setRequests] = useState<ResidentRequest[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const loadRequests = useCallback(async () => {
    setFetching(true);
    setError("");

    try {
      const data = await getRequests(page);

      if (!Array.isArray(data.items)) {
        throw new Error(
          "Nieprawidłowy format odpowiedzi serwera."
        );
      }

      setRequests(data.items);
      setHasMore(data.pagination?.has_more ?? false);
    } catch (err) {
      setRequests([]);
      setHasMore(false);

      setError(
        err instanceof Error
          ? err.message
          : "Nie udało się pobrać wniosków."
      );
    } finally {
      setFetching(false);
    }
  }, [page]);

  useEffect(() => {
    if (user?.role === "mieszkaniec") {
      void loadRequests();
    }
  }, [user, loadRequests]);

  if (loading) {
    return <p>Sprawdzanie sesji...</p>;
  }

  if (!user || user.role !== "mieszkaniec") {
    return (
      <>
        <div className="alert alert-warning">
          Lista wniosków jest dostępna wyłącznie
          dla zalogowanych mieszkańców.
        </div>

        <Link
          href={user ? "/e-mieszkaniec" : "/login"}
          className="btn btn-primary"
        >
          {user ? "Wróć" : "Przejdź do logowania"}
        </Link>
      </>
    );
  }

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <p className="mb-0">
          Tutaj możesz sprawdzić swoje złożone wnioski
          oraz ich aktualne statusy.
        </p>

        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-outline-primary"
            disabled={fetching}
            onClick={() => void loadRequests()}
          >
            Odśwież listę
          </button>

          <Link
            href="/wnioski/nowy"
            className="btn btn-primary"
          >
            Złóż nowy wniosek
          </Link>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {fetching ? (
        <p role="status">Pobieranie wniosków...</p>
      ) : error ? null : requests.length === 0 ? (
        <div className="card shadow-sm">
          <div className="card-body p-4 text-center">
            <h2 className="h5">
              Brak złożonych wniosków
            </h2>

            <p className="text-secondary">
              Na tej stronie pojawią się Twoje
              wnioski po ich wysłaniu.
            </p>

            <Link
              href="/wnioski/nowy"
              className="btn btn-primary"
            >
              Złóż pierwszy wniosek
            </Link>
          </div>
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {requests.map(request => (
            <article
              key={request.id}
              className="card shadow-sm"
            >
              <div className="card-body p-4">
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                  <div>
                    <small className="text-secondary">
                      Wniosek nr {request.id}
                    </small>

                    <h2 className="h5 mt-1 mb-0">
                      {request.subject}
                    </h2>
                  </div>

                  <span
                    className={`badge ${
                      statusClasses[request.status] ??
                      "text-bg-secondary"
                    }`}
                  >
                    {statusLabels[request.status] ??
                      request.status}
                  </span>
                </div>

                <p className="text-secondary mb-2">
                  Rodzaj:{" "}
                  {request.type === "general"
                    ? "Wniosek ogólny"
                    : request.type}
                </p>

                <p className="text-secondary mb-3">
                  Data złożenia:{" "}
                  {new Date(
                    request.created_at
                  ).toLocaleString("pl-PL", {
                    timeZone: "Europe/Warsaw",
                  })}
                </p>

                <hr />

                <h3 className="h6">
                  Treść wniosku
                </h3>

                <p
                  className="mb-0"
                  style={{
                    whiteSpace: "pre-wrap",
                    overflowWrap: "anywhere",
                  }}
                >
                  {request.description}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

      {!error && (page > 1 || hasMore) && (
        <div className="d-flex justify-content-center align-items-center gap-3 mt-4">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            disabled={page === 1 || fetching}
            onClick={() => setPage(page - 1)}
          >
            Poprzednia
          </button>

          <span>Strona {page}</span>

          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            disabled={!hasMore || fetching}
            onClick={() => setPage(page + 1)}
          >
            Następna
          </button>
        </div>
      )}
    </>
  );
}