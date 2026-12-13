export type StructureItem = {
  id: number;
  organ: string;
  position: string;
  competencies: string;
  sort_order: number;
};

export type HistoryItem = {
  id: number;
  year: string;
  title: string;
  text: string;
  sort_order: number;
};

export type ContentSection = "druki" | "regulaminy";

export type ContentDocument = {
  id: number;
  section: "DRUKI" | "REGULAMINY";
  category: string;
  title: string;
  purpose: string;
  file_name: string;
  file_type: string;
  file_size: number;
  is_published: boolean;
  updated_at: string;
  download_url: string;
};

export class ContentError extends Error {
  constructor(public readonly status: number, message: string, public readonly fields: Record<string, string> = {}) {
    super(message);
  }
}

export async function fetchContent<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(path, { ...options, cache: "no-store" });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new ContentError(response.status, data?.error ?? "Nie udało się wykonać operacji.", data?.fields ?? {});
  }
  return response.status === 204 ? undefined as T : response.json();
}
