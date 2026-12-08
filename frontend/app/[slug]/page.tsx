import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ContactForm } from "@/components/contact-form";
import { PublicAnnouncements } from "@/components/public-announcements";
import { findRoute } from "@/lib/routes";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: findRoute(slug)?.title ?? "Nie znaleziono strony" };
}

function DocumentLinks({ file, name }: { file: string; name: string }) {
  return (
    <div className="d-flex flex-wrap justify-content-end gap-2">
      <a className="btn btn-sm btn-outline-primary" href={file} target="_blank" rel="noopener noreferrer" aria-label={`Otwórz ${name}`}>
        Otwórz
      </a>
      <a className="btn btn-sm btn-outline-secondary" href={file} download aria-label={`Pobierz ${name}`}>
        Pobierz
      </a>
    </div>
  );
}

export default async function Section({ params }: Props) {
  const { slug } = await params;
  const route = findRoute(slug);
  if (!route) notFound();
  if (slug === "start") redirect("/");
  if (slug === "przetargi" || slug === "wynajem") {
    return <PublicAnnouncements key={slug} type={slug === "przetargi" ? "TENDER" : "RENTAL"} title={route.title} />;
  }

  if (slug === "struktura") {
    return <section className="container py-5">
      <nav aria-label="Okruszki"><ol className="breadcrumb small"><li className="breadcrumb-item"><Link href="/">Strona główna</Link></li><li className="breadcrumb-item active" aria-current="page">Struktura</li></ol></nav>
      <header className="placeholder-card p-4 p-md-5 mt-3 mb-4">
        <p className="text-uppercase letter-spacing text-secondary small mb-2">Spółdzielnia Mieszkaniowa</p>
        <h1 className="display-6 fw-semibold">{route.title}</h1>
        <p className="lead text-secondary mb-0">Organy spółdzielni i podstawowe jednostki obsługujące mieszkańców Mirmiłowa.</p>
      </header>
      <div className="row g-4">
        <div className="col-md-6 col-xl-3">
          <article className="card h-100 shadow-sm">
            <div className="card-body p-4">
              <h2 className="h5">Walne zgromadzenie</h2>
              <p className="text-secondary mb-0">Członkowie spółdzielni podejmują uchwały w najważniejszych sprawach, rozpatrują sprawozdania i wybierają radę nadzorczą.</p>
            </div>
          </article>
        </div>
        <div className="col-md-6 col-xl-3"><article className="card h-100 shadow-sm"><div className="card-body p-4"><h2 className="h5">Zarząd</h2><p className="text-secondary">Kieruje bieżącą działalnością spółdzielni i realizuje uchwały organów.</p><ul className="mb-0"><li>Prezes Zarządu</li><li>Członek Zarządu ds. technicznych</li><li>Członek Zarządu ds. administracyjnych</li></ul></div></article></div>
        <div className="col-md-6 col-xl-3"><article className="card h-100 shadow-sm"><div className="card-body p-4"><h2 className="h5">Rada nadzorcza</h2><p className="text-secondary">Kontroluje działalność Zarządu i przedstawia spółdzielni opinie oraz wnioski.</p><ul className="mb-0"><li>Przewodniczący Rady</li><li>Zastępca przewodniczącego</li><li>Komisja rewizyjna</li></ul></div></article></div>
        <div className="col-md-6 col-xl-3"><article className="card h-100 shadow-sm"><div className="card-body p-4"><h2 className="h5">Administracja osiedla</h2><p className="text-secondary">Zapewnia obsługę techniczną i organizacyjną mieszkań oraz wspólnych pomieszczeń.</p><ul className="mb-0"><li>Administracja budynków</li><li>Służba techniczna</li><li>Sekretariat i obsługa</li></ul></div></article></div>
      </div>
    </section>;
  }

  if (slug === "historia") {
    return <section className="container py-5">
      <nav aria-label="Okruszki"><ol className="breadcrumb small"><li className="breadcrumb-item"><Link href="/">Strona główna</Link></li><li className="breadcrumb-item active" aria-current="page">Historia</li></ol></nav>
      <header className="placeholder-card p-4 p-md-5 mt-3 mb-4">
        <p className="text-uppercase letter-spacing text-secondary small mb-2">Historia demonstracyjna</p>
        <h1 className="display-6 fw-semibold">{route.title}</h1>
        <p className="lead text-secondary mb-0">Mirmiłowo powstało z potrzeby stworzenia przyjaznego miejsca do życia, pracy i sąsiedzkiej współpracy.</p>
      </header>
      <div className="row g-4">
        {[{year:"1978",title:"Pierwsze decyzje",text:"Rozpoczęto prace planistyczne i przygotowano projekt nowoczesnego osiedla mieszkaniowego."},{year:"1985",title:"Pierwsi mieszkańcy",text:"Oddano pierwsze budynki i utworzono spółdzielcze organizacje odpowiedzialne za bieżące sprawy."},{year:"2005",title:"Modernizacja",text:"Rozpoczęto kompleksową termomodernizację budynków oraz remonty wspólnych przestrzeni."},{year:"Dziś",title:"Wspólnota",text:"Mirmiłowo rozwija się dzięki wspólnym inicjatywom mieszkańców i nowoczesnym rozwiązaniom."}].map(item => <div className="col-md-6" key={item.year}><article className="card h-100"><div className="card-body p-4"><span className="badge text-bg-success mb-3">{item.year}</span><h2 className="h5">{item.title}</h2><p className="text-secondary mb-0">{item.text}</p></div></article></div>)}
      </div>
    </section>;
  }

  if (slug === "kontakt") {
    return <ContactForm />;
  }

  if (slug === "druki") {
    const documents = [
      {name:"Druk zgłoszenia awarii części wspólnej",purpose:"Zgłoszenie usterki w budynku lub na osiedlu",format:"HTML",file:"/dokumenty/druk-zgloszenie-awarii.html"},
      {name:"Wzór wniosku o przydział parkingu",purpose:"Złożenie wniosku o miejsce postojowe",format:"HTML",file:"/dokumenty/wniosek-parking.html"},
      {name:"Wzór wniosku o remont lokalu",purpose:"Zgłoszenie planowanej modernizacji lub remontu",format:"HTML",file:"/dokumenty/wniosek-remont.html"},
      {name:"Wzór wniosku o zgodę na wymianę stolarki",purpose:"Wniosek o wykonanie zmian w obrębie lokalu",format:"HTML",file:"/dokumenty/wzor-wniosek-stolarka.html"},
      {name:"Druk zgłoszenia zmiany danych",purpose:"Aktualizacja danych kontaktowych lub meldunkowych",format:"HTML",file:"/dokumenty/zmiana-danych.html"},
    ];
    return <section className="container py-5">
      <nav aria-label="Okruszki"><ol className="breadcrumb small"><li className="breadcrumb-item"><Link href="/">Strona główna</Link></li><li className="breadcrumb-item active" aria-current="page">Druki i wnioski</li></ol></nav>
      <header className="placeholder-card p-4 p-md-5 mt-3 mb-4"><h1 className="display-6 fw-semibold">{route.title}</h1><p className="lead text-secondary mb-0">Katalog dokumentów dostępnych dla mieszkańców.</p></header>
      <div className="card shadow-sm"><div className="table-responsive"><table className="table table-hover align-middle mb-0"><thead><tr><th scope="col">Nazwa dokumentu</th><th scope="col">Przeznaczenie</th><th scope="col">Format</th><th scope="col"><span className="visually-hidden">Działania</span></th></tr></thead><tbody>{documents.map(doc => <tr key={doc.file}><th scope="row" className="fw-semibold">{doc.name}</th><td>{doc.purpose}</td><td><span className="badge text-bg-light border">{doc.format}</span></td><td className="text-end"><DocumentLinks file={doc.file} name={doc.name} /></td></tr>)}</tbody></table></div></div>
    </section>;
  }

  if (slug === "regulaminy") {
    const documents = [
      {name:"Statut Spółdzielni Mieszkaniowej",purpose:"Zasady działania i organizacji spółdzielni",format:"HTML",file:"/dokumenty/statut.html"},
      {name:"Regulamin porządku domowego",purpose:"Zasady współżycia mieszkańców i porządku na klatkach",format:"HTML",file:"/dokumenty/regulamin-porzadku-domowego.html"},
      {name:"Regulamin lokali i pomieszczeń",purpose:"Wynajem oraz użytkowanie pomieszczeń wspólnych",format:"HTML",file:"/dokumenty/regulamin-lokali.html"},
      {name:"Regulamin terenów zielonych",purpose:"Zasady korzystania z ogrodów i miejsc rekreacyjnych",format:"HTML",file:"/dokumenty/regulamin-ogrodow.html"},
    ];
    return <section className="container py-5">
      <nav aria-label="Okruszki"><ol className="breadcrumb small"><li className="breadcrumb-item"><Link href="/">Strona główna</Link></li><li className="breadcrumb-item active" aria-current="page">Statut i regulaminy</li></ol></nav>
      <header className="placeholder-card p-4 p-md-5 mt-3 mb-4"><h1 className="display-6 fw-semibold">Statut i regulaminy</h1><p className="lead text-secondary mb-0">Demonstracyjny statut i regulaminy spółdzielni.</p></header>
      <div className="card shadow-sm"><div className="table-responsive"><table className="table table-hover align-middle mb-0"><thead><tr><th scope="col">Nazwa dokumentu</th><th scope="col">Przeznaczenie</th><th scope="col">Format</th><th scope="col"><span className="visually-hidden">Działania</span></th></tr></thead><tbody>{documents.map(doc => <tr key={doc.file}><th scope="row" className="fw-semibold">{doc.name}</th><td>{doc.purpose}</td><td><span className="badge text-bg-light border">{doc.format}</span></td><td className="text-end"><DocumentLinks file={doc.file} name={doc.name} /></td></tr>)}</tbody></table></div></div>
    </section>;
  }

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
