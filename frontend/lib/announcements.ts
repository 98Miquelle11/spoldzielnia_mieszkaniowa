export type AnnouncementKind = "TENDER" | "RENTAL";
export type AnnouncementStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type ProcedureStatus = "ANNOUNCED" | "IN_PROGRESS" | "EVALUATION" | "CLOSED" | "CANCELLED";
export type RentalType = "PREMISES" | "PARKING_SPACE" | "ROOM";
export type Availability = "AVAILABLE" | "RESERVED" | "RENTED";

export const announcementKinds: Record<AnnouncementKind, string> = { TENDER: "Przetarg", RENTAL: "Wynajem" };
export const announcementStatuses: Record<AnnouncementStatus, string> = {
  DRAFT: "Szkic", PUBLISHED: "Opublikowane", ARCHIVED: "Ukryte",
};
export const procedureStatuses: Record<ProcedureStatus, string> = {
  ANNOUNCED: "Ogłoszony", IN_PROGRESS: "W toku", EVALUATION: "Ocena ofert",
  CLOSED: "Rozstrzygnięty", CANCELLED: "Unieważniony",
};
export const rentalTypes: Record<RentalType, string> = {
  PREMISES: "Lokal", PARKING_SPACE: "Miejsce parkingowe", ROOM: "Pomieszczenie",
};
export const availabilities: Record<Availability, string> = {
  AVAILABLE: "Dostępne", RESERVED: "Zarezerwowane", RENTED: "Wynajęte",
};
export const announcementLists: Record<AnnouncementKind, string> = { TENDER: "/przetargi", RENTAL: "/wynajem" };

export type AnnouncementDocument = { id?: number; name: string; file_type: string; download_url?: string; url?: string };

export type AnnouncementSummary = {
  id: number;
  type: AnnouncementKind;
  title: string;
  deadline_at: string | null;
  procedure_status: ProcedureStatus;
  rental_type?: RentalType | null;
  area?: number | null;
  price?: number | null;
  availability?: Availability | null;
};

export type PublicAnnouncement = AnnouncementSummary & { details_url: string };
export type AnnouncementDetails = AnnouncementSummary & {
  slug: string;
  content: string;
  premises_description?: string | null;
  contact_info?: string | null;
  documents: AnnouncementDocument[];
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
