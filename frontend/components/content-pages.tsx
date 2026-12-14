"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ContentError, fetchContent, type ContentDocument, type ContentSection, type HistoryItem, type StructureItem } from "@/lib/content";

function errorMessage(error: unknown) {
  return error instanceof ContentError ? error.message : "Nie udało się połączyć z serwerem.";
}

function DocumentLinks({ file, name, canPreview }: { file: string; name: string; canPreview: boolean }) {
  return <div className="d-flex flex-wrap justify-content-end gap-2">
    {canPreview && <a className="btn btn-sm btn-outline-primary" href={`${file}?view=inline`} target="_blank" rel="noopener noreferrer" aria-label={`Otwórz ${name}`}>Otwórz</a>}
    <a className="btn btn-sm btn-outline-secondary" href={file} download aria-label={`Pobierz ${name}`}>Pobierz</a>
  </div>;
}

export function StructureContent() {
  const [items, setItems] = useState<StructureItem[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    void fetchContent<{ items: StructureItem[] }>("/api/content/structure", { signal: controller.signal })
      .then(data => {
        setItems(data.items);
        setError("");
      })
      .catch(error => {
        if (controller.signal.aborted) return;
        setError(errorMessage(error));
      });
    return () => controller.abort();
  }, []);

  return <section className="container py-5">
    <nav aria-label="Okruszki"><ol className="breadcrumb small"><li className="breadcrumb-item"><Link href="/">Strona główna</Link></li><li className="breadcrumb-item active" aria-current="page">Struktura</li></ol></nav>
    <header className="placeholder-card p-4 p-md-5 mt-3 mb-4">
      <p className="text-uppercase letter-spacing text-secondary small mb-2">Spółdzielnia Mieszkaniowa</p>
      <h1 className="display-6 fw-semibold">Struktura</h1>
      <p className="lead text-secondary mb-0">Organy spółdzielni i podstawowe jednostki obsługujące mieszkańców Mirmiłowa.</p>
    </header>
    {error && <p className="alert alert-danger">{error}</p>}
    <div className="row g-4">{items.map(item => <div className="col-md-6 col-xl-3" key={item.id}><article className="card h-100 shadow-sm"><div className="card-body p-4"><h2 className="h5">{item.organ}</h2><p className="text-secondary mb-2">{item.competencies}</p><p className="mb-0 fw-semibold">{item.position}</p></div></article></div>)}</div>
  </section>;
}

export function HistoryContent() {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    void fetchContent<{ items: HistoryItem[] }>("/api/content/history", { signal: controller.signal })
      .then(data => {
        setItems(data.items);
        setError("");
      })
      .catch(error => {
        if (controller.signal.aborted) return;
        setError(errorMessage(error));
      });
    return () => controller.abort();
  }, []);

  return <section className="container py-5">
    <nav aria-label="Okruszki"><ol className="breadcrumb small"><li className="breadcrumb-item"><Link href="/">Strona główna</Link></li><li className="breadcrumb-item active" aria-current="page">Historia</li></ol></nav>
    <header className="placeholder-card p-4 p-md-5 mt-3 mb-4">
      <p className="text-uppercase letter-spacing text-secondary small mb-2">Historia demonstracyjna</p>
      <h1 className="display-6 fw-semibold">Historia</h1>
      <p className="lead text-secondary mb-0">Mirmiłowo powstało z potrzeby stworzenia przyjaznego miejsca do życia, pracy i sąsiedzkiej współpracy.</p>
    </header>
    {error && <p className="alert alert-danger">{error}</p>}
    <div className="row g-4">{items.map(item => <div className="col-md-6" key={item.id}><article className="card h-100"><div className="card-body p-4"><span className="badge text-bg-success mb-3">{item.year}</span><h2 className="h5">{item.title}</h2><p className="text-secondary mb-0">{item.text}</p></div></article></div>)}</div>
  </section>;
}

export function DocumentCatalog({ section }: { section: ContentSection }) {
  const [items, setItems] = useState<ContentDocument[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [pendingSearch, setPendingSearch] = useState("");
  const [error, setError] = useState("");

  const title = section === "druki" ? "Druki i wnioski" : "Statut i regulaminy";
  const description = section === "druki"
    ? "Katalog dokumentów dostępnych dla mieszkańców."
    : "Statut i regulaminy spółdzielni dostępne dla mieszkańców.";

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ section });
    if (category) params.set("category", category);
    if (search) params.set("search", search);
    void fetchContent<{ items: ContentDocument[]; categories: string[] }>(`/api/content/documents?${params.toString()}`, { signal: controller.signal })
      .then(data => {
        setItems(data.items);
        setCategories(data.categories);
        setError("");
      })
      .catch(error => {
        if (controller.signal.aborted) return;
        setError(errorMessage(error));
      });
    return () => controller.abort();
  }, [section, category, search]);

  const empty = useMemo(() => items.length === 0, [items]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearch(pendingSearch.trim());
  }

  return <section className="container py-5">
    <nav aria-label="Okruszki"><ol className="breadcrumb small"><li className="breadcrumb-item"><Link href="/">Strona główna</Link></li><li className="breadcrumb-item active" aria-current="page">{title}</li></ol></nav>
    <header className="placeholder-card p-4 p-md-5 mt-3 mb-4"><h1 className="display-6 fw-semibold">{title}</h1><p className="lead text-secondary mb-0">{description}</p></header>
    <form className="row g-3 mb-3" onSubmit={submitSearch}>
      <div className="col-md-6"><label className="form-label" htmlFor={`${section}-search`}>Wyszukiwarka</label><input id={`${section}-search`} className="form-control" value={pendingSearch} onChange={event => setPendingSearch(event.target.value)} placeholder="Nazwa, opis lub kategoria" /></div>
      <div className="col-md-4"><label className="form-label" htmlFor={`${section}-category`}>Kategoria</label><select id={`${section}-category`} className="form-select" value={category} onChange={event => setCategory(event.target.value)}><option value="">Wszystkie</option>{categories.map(value => <option value={value} key={value}>{value}</option>)}</select></div>
      <div className="col-md-2 d-flex align-items-end"><button className="btn btn-primary w-100" type="submit">Szukaj</button></div>
    </form>
    {error && <p className="alert alert-danger">{error}</p>}
    {empty ? <p className="alert alert-info mb-0">Brak opublikowanych dokumentów dla wybranych filtrów.</p> : <div className="card shadow-sm"><div className="table-responsive"><table className="table table-hover align-middle mb-0"><thead><tr><th scope="col">Nazwa dokumentu</th><th scope="col">Kategoria</th><th scope="col">Przeznaczenie</th><th scope="col">Format</th><th scope="col"><span className="visually-hidden">Działania</span></th></tr></thead><tbody>{items.map(doc => <tr key={doc.id}><th scope="row" className="fw-semibold">{doc.title}</th><td>{doc.category}</td><td>{doc.purpose}</td><td><span className="badge text-bg-light border">{doc.file_name.split(".").pop()?.toUpperCase() ?? doc.file_type}</span></td><td className="text-end"><DocumentLinks file={doc.download_url} name={doc.title} canPreview={["application/pdf", "text/html", "text/plain"].includes(doc.file_type)} /></td></tr>)}</tbody></table></div></div>}
  </section>;
}
