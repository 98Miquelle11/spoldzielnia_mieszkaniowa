export type AnnouncementKind = "TENDER" | "RENTAL";
export type AnnouncementStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export const announcementKinds: Record<AnnouncementKind, string> = { TENDER: "Przetarg", RENTAL: "Wynajem" };
export const announcementStatuses: Record<AnnouncementStatus, string> = {
  DRAFT: "Szkic", PUBLISHED: "Opublikowane", ARCHIVED: "Ukryte",
};
export const announcementLists: Record<AnnouncementKind, string> = { TENDER: "/przetargi", RENTAL: "/wynajem" };

export type AnnouncementSummary = {
  id: number;
  type: AnnouncementKind;
  title: string;
  deadline_at: string | null;
};

export type PublicAnnouncement = AnnouncementSummary & { details_url: string };
export type AnnouncementDetails = AnnouncementSummary & {
  slug: string;
  content: string;
  premises_description?: string | null;
  contact_info?: string | null;
};

export type AdminAnnouncement = AnnouncementSummary & { status: AnnouncementStatus };
export type AdminAnnouncementDetails = AnnouncementDetails & AdminAnnouncement;

export type AnnouncementsPage<T> = {
  items: T[];
  pagination: { page: number; limit: number; has_more: boolean };
};

export class AnnouncementError extends Error {
  constructor(public readonly status: number, message: string, public readonly fields: Record<string, string>) {
    super(message);
  }
}

export async function fetchAnnouncements<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(path, { ...options, cache: "no-store" });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new AnnouncementError(response.status, data?.error ?? "Nie udało się wykonać operacji.", data?.fields ?? {});
  }
  return response.status === 204 ? undefined as T : response.json();
}
