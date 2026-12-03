export type RequestStatus =
  | "submitted"
  | "in_progress"
  | "closed"
  | "rejected";

export type RequestInput = {
  type: string;
  subject: string;
  description: string;
  signature_simulated: boolean;
};

export type ResidentRequest = {
  id: number;
  type: string;
  subject: string;
  description: string;
  status: RequestStatus;
  created_at: string;
};

export type RequestPage = {
  items: ResidentRequest[];
  pagination?: {
    page: number;
    limit: number;
    has_more: boolean;
  };
};

export const statusLabels: Record<RequestStatus, string> = {
  submitted: "Wysłany",
  in_progress: "W trakcie",
  closed: "Zakończony",
  rejected: "Odrzucony",
};

export const statusClasses: Record<RequestStatus, string> = {
  submitted: "text-bg-primary",
  in_progress: "text-bg-warning",
  closed: "text-bg-success",
  rejected: "text-bg-danger",
};

export const MAX_ATTACHMENTS = 3;

export const MAX_FILE_SIZE = 5 * 1024 * 1024;

export const ALLOWED_FILE_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
];

async function requestApi<T>(
  path: string = "",
  init: RequestInit = {}
): Promise<T> {
  const response = await fetch(
    `/api/resident/requests${path}`,
    {
      ...init,
      credentials: "same-origin",
      cache: "no-store",
      signal: AbortSignal.timeout(30000),
    }
  );

  if (response.status === 404) {
    throw new Error(
      "Moduł wniosków jest obecnie niedostępny."
    );
  }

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

export async function createRequest(
  input: RequestInput,
  attachments: File[]
) {
  const formData = new FormData();

  formData.append(
    "request",
    JSON.stringify(input)
  );

  for (const file of attachments) {
    formData.append("attachments", file);
  }

  return requestApi<{
    id: number;
    status: RequestStatus;
  }>("", {
    method: "POST",
    body: formData,
  });
}

export async function getRequests(page = 1) {
  return requestApi<RequestPage>(
    `?page=${page}&limit=20`
  );
}