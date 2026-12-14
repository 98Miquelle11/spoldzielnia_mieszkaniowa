import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import {
  announcementKinds, announcementLists, availabilities, procedureStatuses, rentalTypes,
  type AnnouncementDetails,
} from "@/lib/announcements";
import { formatEventDate } from "@/lib/events";

const getAnnouncement = cache(async (path: string): Promise<AnnouncementDetails | null> => {
  const backend = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:8080";
  const response = await fetch(`${backend}/api/announcements/${path}`, {
    cache: "no-store", signal: AbortSignal.timeout(10000),
  }).catch(() => null);

  if (response?.status === 404 || response?.status === 400) notFound();
  return response?.ok ? response.json() : null;
});

export async function publicAnnouncementTitle(path: string) {
  return (await getAnnouncement(path))?.title ?? "Ogłoszenie";
}

export async function PublicAnnouncementDetail({ path }: { path: string }) {
  const item = await getAnnouncement(path);
  if (!item) {
    return <section className="container py-5">
      <h1 className="h3">Ogłoszenie chwilowo niedostępne</h1>
      <p>Odśwież stronę, aby spróbować ponownie.</p>
    </section>;
  }

  const formatNumber = (value: number) => new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 2 }).format(value);
  return <section className="container py-5">
    <Link href={announcementLists[item.type]} className="d-inline-block mb-3">Wróć do listy ogłoszeń</Link>
    <article className="card shadow-sm">
      <div className="card-body p-4 p-md-5">
        <p className="text-secondary mb-2">{announcementKinds[item.type]}</p>
        <h1 className="h2 text-break">{item.title}</h1>
        {item.type === "TENDER" && <p>
          <strong>Status postępowania:</strong>{" "}
          <span className="badge text-bg-primary">{procedureStatuses[item.procedure_status]}</span>
        </p>}
        {item.deadline_at && <p>
          <strong>Termin składania ofert:</strong>{" "}
          <time dateTime={item.deadline_at}>{formatEventDate(item.deadline_at)}</time>
        </p>}
        {item.content && <p style={{ whiteSpace: "pre-wrap" }}>{item.content}</p>}
        {item.type === "TENDER" && item.documents?.length > 0 && <section className="mb-4">
          <h2 className="h5">Dokumenty przetargowe</h2>
          <ul className="list-group">
            {item.documents.map(document => <li className="list-group-item d-flex flex-wrap justify-content-between align-items-center gap-2" key={document.id}>
              <span>{document.name} <span className="badge text-bg-light border">{document.file_type}</span></span>
              <a className="btn btn-sm btn-outline-primary" href={document.download_url} target="_blank" rel="noopener noreferrer">
                Pobierz
              </a>
            </li>)}
          </ul>
        </section>}
        {item.type === "RENTAL" && <section className="mb-4">
          <h2 className="h5">Parametry oferty</h2>
          <dl className="row mb-0">
            <dt className="col-sm-4">Rodzaj</dt><dd className="col-sm-8">{item.rental_type ? rentalTypes[item.rental_type] : "—"}</dd>
            <dt className="col-sm-4">Powierzchnia</dt><dd className="col-sm-8">{item.area != null ? `${formatNumber(item.area)} m²` : "Nie podano"}</dd>
            <dt className="col-sm-4">Cena miesięczna</dt><dd className="col-sm-8">{item.price != null ? `${formatNumber(item.price)} zł/mies.` : "Nie podano"}</dd>
            <dt className="col-sm-4">Dostępność</dt><dd className="col-sm-8">{item.availability ? availabilities[item.availability] : "—"}</dd>
          </dl>
        </section>}
        {item.premises_description && <section>
          <h2 className="h5">Opis lokalu lub pomieszczenia</h2>
          <p style={{ whiteSpace: "pre-wrap" }}>{item.premises_description}</p>
        </section>}
        {item.contact_info && <section>
          <h2 className="h5">Dane kontaktowe</h2>
          <p style={{ whiteSpace: "pre-wrap" }}>{item.contact_info}</p>
        </section>}
      </div>
    </article>
  </section>;
}
