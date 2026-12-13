// Wspólny klient JSON dla modułów inwestycji i czatu.
// Zachowuje konwencje istniejącego kodu: jedno źródło, timeout 15 s, polskie komunikaty błędów.

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly fields: Record<string, string> = {},
    public readonly code = "",
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

const defaultMessages: Record<number, string> = {
  400: "Nieprawidłowe dane lub adres.",
  401: "Sesja wygasła. Zaloguj się ponownie.",
  403: "Brak uprawnień do tej operacji.",
  404: "Nie znaleziono zasobu.",
  429: "Zbyt wiele żądań. Poczekaj chwilę.",
};

export function isSessionExpired(error: unknown): boolean {
  return error instanceof ApiRequestError && error.status === 401;
}

export function errorMessage(error: unknown, fallback = "Nie udało się wykonać operacji."): string {
  return error instanceof Error ? error.message : fallback;
}

export async function apiRequest<T = void>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body !== undefined) headers.set("Content-Type", "application/json");
  const timeout = AbortSignal.timeout(15000);
  const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout;

  let response: Response;
  try {
    response = await fetch(path, { ...init, headers, signal, credentials: "same-origin", cache: "no-store" });
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new ApiRequestError("Nie można połączyć się z serwerem. Spróbuj ponownie.", 0);
  }
  if (response.status === 204) return undefined as T;

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new ApiRequestError(
      response.ok
        ? "Serwer zwrócił nieprawidłową odpowiedź."
        : `Nie udało się wykonać operacji (HTTP ${response.status}).`,
      response.status,
    );
  }
  if (!response.ok) {
    const payload = typeof data === "object" && data !== null ? (data as Record<string, unknown>) : {};
    const fields: Record<string, string> = {};
    if (typeof payload.fields === "object" && payload.fields !== null) {
      for (const [name, message] of Object.entries(payload.fields)) {
        if (typeof message === "string") fields[name] = message;
      }
    }
    throw new ApiRequestError(
      typeof payload.error === "string" ? payload.error : (defaultMessages[response.status] ?? "Nie udało się wykonać operacji."),
      response.status,
      fields,
      typeof payload.code === "string" ? payload.code : "",
    );
  }
  return data as T;
}

export type Pagination = { page: number; limit: number; has_more: boolean };

export function isPagination(value: unknown): value is Pagination {
  if (!value || typeof value !== "object") return false;
  const p = value as Record<string, unknown>;
  return typeof p.page === "number" && Number.isSafeInteger(p.page) && p.page >= 1 &&
    typeof p.limit === "number" && Number.isInteger(p.limit) && p.limit >= 1 && p.limit <= 50 &&
    typeof p.has_more === "boolean";
}
