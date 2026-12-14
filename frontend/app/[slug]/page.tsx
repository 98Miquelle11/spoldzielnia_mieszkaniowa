import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ContactForm } from "@/components/contact-form";
import { DocumentCatalog, HistoryContent, StructureContent } from "@/components/content-pages";
import { PublicAnnouncements } from "@/components/public-announcements";
import { findRoute } from "@/lib/routes";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: findRoute(slug)?.title ?? "Nie znaleziono strony" };
}

export default async function Section({ params, searchParams }: Props) {
  const { slug } = await params;
  const route = findRoute(slug);
  if (!route) return notFound();
  if (slug === "start") redirect("/");
  if (slug === "przetargi" || slug === "wynajem") {
    const type = slug === "przetargi" ? "TENDER" : "RENTAL";
    const query = await searchParams;
    const keys = type === "TENDER"
      ? ["procedure_status", "deadline_status"]
      : ["rental_type", "availability", "min_area", "max_area", "min_price", "max_price"];
    const filters = Object.fromEntries(keys.flatMap(key => {
      const value = query[key];
      return typeof value === "string" && value ? [[key, value]] : [];
    }));
    return <PublicAnnouncements key={JSON.stringify(filters)} type={type} title={route.title} filters={filters} />;
  }
  if (slug === "struktura") return <StructureContent />;
  if (slug === "historia") return <HistoryContent />;
  if (slug === "kontakt") return <ContactForm />;
  if (slug === "druki") return <DocumentCatalog section="druki" />;
  if (slug === "regulaminy") return <DocumentCatalog section="regulaminy" />;

  return <section className="container py-5">
	<nav aria-label="Okruszki"><ol className="breadcrumb small"><li className="breadcrumb-item"><Link href="/">Strona główna</Link></li><li className="breadcrumb-item active" aria-current="page">{route.title}</li></ol></nav>
	<div className="placeholder-card p-4 p-md-5 mt-3">
	  <span className="badge text-bg-secondary mb-3">Etap w przygotowaniu</span>
	  <h1 className="display-6 fw-semibold">{route.title}</h1>
	  <p className="lead text-secondary">{route.description}</p>
	  <p>Ta podstrona jest już dostępna w nawigacji. Jej właściwa funkcjonalność zostanie dodana w jednym z kolejnych etapów projektu.</p>
	  <Link href="/" className="btn btn-primary mt-3">Wróć na stronę główną</Link>
	</div>
  </section>;
}
