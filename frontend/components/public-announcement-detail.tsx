import Link from "next/link";
import { notFound } from "next/navigation";
import { announcementKinds, announcementLists, type AnnouncementDetails } from "@/lib/announcements";
import { formatEventDate } from "@/lib/events";

export async function PublicAnnouncementDetail({ path }: { path: string }) {
  const backend = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:8080";
  const response = await fetch(`${backend}/api/announcements/${path}`, {
    cache: "no-store", signal: AbortSignal.timeout(10000),
  }).catch(() => null);

  if (response?.status === 404 || response?.status === 400) notFound();
  if (!response?.ok) {
    return <section className="container py-5">
      <h1 className="h3">Ogłoszenie chwilowo niedostępne</h1>
      <p>Odśwież stronę, aby spróbować ponownie.</p>
    </section>;
  }

  const item: AnnouncementDetails = await response.json();
  return <section className="container py-5">
    <Link href={announcementLists[item.type]} className="d-inline-block mb-3">Wróć do listy ogłoszeń</Link>
    <article className="card shadow-sm">
      <div className="card-body p-4 p-md-5">
        <p className="text-secondary mb-2">{announcementKinds[item.type]}</p>
        <h1 className="h2 text-break">{item.title}</h1>
        {item.deadline_at && <p>
          <strong>Termin składania ofert:</strong>{" "}
          <time dateTime={item.deadline_at}>{formatEventDate(item.deadline_at)}</time>
        </p>}
        {item.content && <p style={{ whiteSpace: "pre-wrap" }}>{item.content}</p>}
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
