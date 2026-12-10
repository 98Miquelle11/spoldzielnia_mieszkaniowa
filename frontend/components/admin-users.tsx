"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./auth";

type StatusFilter =
  | "pending"
  | "active"
  | "rejected"
  | "all";

const statusLabels: Record<StatusFilter, string> = {
  pending: "Oczekujące",
  active: "Aktywne",
  rejected: "Odrzucone",
  all: "Wszystkie",
};

type ResidentAccount = {
  id: number;
  email: string;
  role: "mieszkaniec";
  status: "pending" | "active" | "rejected";
  created_at: string;
};

type AccountPage = {
  items: ResidentAccount[];
  pagination: {
    page: number;
    limit: number;
    has_more: boolean;
  };
};

async function adminRequest<T>(
  path: string = "",
  init: RequestInit = {}
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");

  const response = await fetch(`/api/admin/users${path}`, {
    ...init,
    headers,
    credentials: "same-origin",
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error(
      "Nie można odczytać odpowiedzi serwera."
    );
  }

  if (!response.ok) {
    throw new Error(
      data.error ?? "Nie udało się wykonać operacji."
    );
  }

  return data as T;
}

export function AdminUsers() {
  const { user, loading } = useAuth();

  const [users, setUsers] = useState<ResidentAccount[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [fetching, setFetching] = useState(true);
  const [pending, setPending] = useState(false);
  const [statusFilter, setStatusFilter] =
  useState<StatusFilter>("pending");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const loadUsers = useCallback(async () => {
    setFetching(true);
    setError("");

    try {
      const data = await adminRequest<AccountPage>(
        `?status=${statusFilter}&page=${page}&limit=20`
      );

      setUsers(data.items);
      setHasMore(data.pagination.has_more);

      if (data.items.length === 0 && page > 1) {
        setPage(page - 1);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Nie udało się pobrać użytkowników."
      );
    } finally {
      setFetching(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    if (user?.role === "admin") {
      void loadUsers();
    }
  }, [user, loadUsers]);

  async function changeStatus(
    account: ResidentAccount,
    status: "active" | "rejected"
  ) {
    const action =
      status === "active" ? "zatwierdzić" : "odrzucić";

    if (
      !window.confirm(
        `Czy na pewno chcesz ${action} konto ${account.email}?`
      )
    ) {
      return;
    }

    setPending(true);
    setError("");
    setMessage("");

    try {
      await adminRequest(`/${account.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });

      setMessage(
        status === "active"
          ? `Konto ${account.email} zostało zatwierdzone.`
          : `Konto ${account.email} zostało odrzucone.`
      );

      await loadUsers();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Nie udało się zmienić statusu konta."
      );
    } finally {
      setPending(false);
    }
  }

  if (loading) {
    return (
      <div className="container py-5">
        <p>Sprawdzanie sesji...</p>
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="container py-5">
        <div className="alert alert-warning">
          Nie masz uprawnień do zarządzania użytkownikami.
        </div>

        <Link href={user ? "/" : "/login"} className="btn btn-primary">
            {user ? "Wróć na stronę główną" : "Przejdź do logowania"}
        </Link>
      </div>
    );
  }

  return (
    <div className="container py-5">
      <h1 className="mb-4">Zarządzanie użytkownikami</h1>

      <div className="d-flex flex-wrap gap-2 mb-4"
        role="group"
        aria-label="Filtrowanie kont według statusu">

        {(
          ["pending", "active", "rejected", "all"] as const
        ).map(status => (
          <button
            key={status}
            type="button"
            className={
              statusFilter === status
                ? "btn btn-primary"
                : "btn btn-outline-primary"
            }
            aria-pressed={statusFilter === status}
            disabled={
              fetching ||
              pending ||
              statusFilter === status
            }
            onClick={() => {
              setUsers([]);
              setFetching(true);
              setPage(1);
              setStatusFilter(status);
              setMessage("");
            }}
          >
            {statusLabels[status]}
          </button>
        ))}

      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {message && (
        <div className="alert alert-success" role="status">
          {message}
        </div>
      )}

      <div className="card shadow-sm">
        <div className="card-body p-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <h2 className="h4 mb-0">
              {statusFilter === "all"
                ? "Wszystkie konta mieszkańców"
                : `Konta – ${statusLabels[statusFilter]}`}
            </h2>

            <button
              type="button"
              className="btn btn-outline-primary"
              disabled={fetching || pending}
              onClick={() => void loadUsers()}
            >
              Odśwież listę
            </button>
          </div>

          {fetching ? (
            <p role="status">Pobieranie użytkowników...</p>
          ) : users.length === 0 && !error ? (
            <p className="text-secondary mb-0">
              Brak kont dla wybranego statusu.
            </p>
          ) : (
            <div className="table-responsive">
              <table className="table table-striped align-middle">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Adres e-mail</th>
                    <th>Data rejestracji</th>
                    <th>Status</th>
                    <th>Akcje</th>
                  </tr>
                </thead>

                <tbody>
                  {users.map(account => (
                    <tr key={account.id}>
                      <td>{account.id}</td>
                      <td>{account.email}</td>
                      <td>
                        {new Date(
                          account.created_at
                        ).toLocaleString("pl-PL", {
                          timeZone: "Europe/Warsaw",
                        })}
                      </td>

                      <td>
                        <span
                          className={`badge ${
                            account.status === "active"
                              ? "text-bg-success"
                              : account.status === "rejected"
                                ? "text-bg-danger"
                                : "text-bg-warning"
                          }`}
                        >
                          {account.status === "active"
                            ? "Aktywne"
                            : account.status === "rejected"
                              ? "Odrzucone"
                              : "Oczekuje"}
                        </span>
                      </td>

                      <td>
                          {account.status === "pending" ? (
                            <div className="d-flex flex-wrap gap-2">

                              <button
                                type="button"
                                className="btn btn-success btn-sm"
                                disabled={pending || fetching}
                                onClick={() =>
                                  void changeStatus(account, "active")
                                }
                              >
                                Zatwierdź
                              </button>

                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                disabled={pending || fetching}
                                onClick={() =>
                                  void changeStatus(account, "rejected")
                                }
                              >
                                Odrzuć
                              </button>

                            </div>
                          ) : (
                            <span className="text-secondary">
                              Brak akcji
                            </span>
                          )}
                        </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="d-flex align-items-center gap-3 mt-4">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              disabled={page === 1 || fetching || pending}
              onClick={() => setPage(page - 1)}
            >
              Poprzednia
            </button>

            <span>Strona {page}</span>

            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              disabled={!hasMore || fetching || pending}
              onClick={() => setPage(page + 1)}
            >
              Następna
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}