export type RequestMode = "resident" | "admin";
export type RequestStatus = "submitted" | "in_progress" | "closed" | "rejected";

export const statusLabels: Record<RequestStatus, string> = {
  submitted: "Wysłany",
  in_progress: "W trakcie",
  closed: "Zakończony",
  rejected: "Odrzucony",
};

export const statusTransitions: Record<RequestStatus, RequestStatus[]> = {
  submitted: ["in_progress", "rejected"],
  in_progress: ["closed", "rejected"],
  closed: [],
  rejected: [],
};

export const requestTypes: Record<string, string> = {
  general: "Sprawa ogólna",
  repair: "Awaria lub naprawa",
  renovation: "Remont lokalu",
  parking: "Miejsce parkingowe",
};

export type ResidentRequest = {
  id: number;
  user_id: number;
  type: string;
  subject: string;
  description: string;
  signature_simulated_at: string | null;
  status: RequestStatus;
  created_at: string;
  updated_at: string;
};

export type RequestDetails = ResidentRequest & {
  history: { status: RequestStatus; changed_by: number; created_at: string }[];
  attachments: { id: number; filename: string; content_type: string; size_bytes: number }[];
};

export type RequestList = {
  items: ResidentRequest[];
  pagination: { has_more: boolean };
};

export const requestPath = { resident: "/wnioski", admin: "/admin/wnioski" };
export const requestApi = (mode: RequestMode) => `/api/${mode}/requests`;

export class RequestError extends Error {
  constructor(public readonly status: number, message: string, public readonly fields: Record<string, string>) {
    super(message);
  }
}

export async function fetchRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(path, { ...options, cache: "no-store" });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new RequestError(response.status, data?.error ?? "Nie udało się wykonać operacji.", data?.fields ?? {});
  }
  return response.json();
}

const dateFormat = new Intl.DateTimeFormat("pl-PL", {
  timeZone: "Europe/Warsaw", dateStyle: "medium", timeStyle: "short",
});
export const formatRequestDate = (value: string) => dateFormat.format(new Date(value));

export const MAX_ATTACHMENTS = 3;
export const MAX_FILE_SIZE = 5 * 1024 * 1024;

export function createRequest(input: {
  type: string; subject: string; description: string; signature_simulated: boolean;
}, attachments: File[]) {
  const body = new FormData();
  body.set("request", JSON.stringify(input));
  for (const file of attachments) body.append("attachments", file);
  return fetchRequest<{ id: number; status: RequestStatus }>(requestApi("resident"), {
    method: "POST", body, signal: AbortSignal.timeout(30000),
  });
}
