"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useAuth } from "./auth";
import { ContentError, fetchContent, type ContentDocument, type HistoryItem, type StructureItem } from "@/lib/content";

type Section = "druki" | "regulaminy";
type PublicationFilter = "all" | "published" | "hidden";

type DocumentDraft = {
  id: number | null;
  section: Section;
  category: string;
  title: string;
  purpose: string;
  is_published: boolean;
};

const emptyStructure = (): StructureItem => ({ id: Date.now(), organ: "", position: "", competencies: "", sort_order: 0 });
const emptyHistory = (): HistoryItem => ({ id: Date.now(), year: "", title: "", text: "", sort_order: 0 });
const emptyDocument = (): DocumentDraft => ({ id: null, section: "druki", category: "", title: "", purpose: "", is_published: true });

function message(error: unknown) {
  return error instanceof ContentError ? error.message : "Nie udało się połączyć z serwerem.";
}

export function AdminContent() {
  const auth = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [structure, setStructure] = useState<StructureItem[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [documents, setDocuments] = useState<ContentDocument[]>([]);
  const [categories, setCategories] = useState<string[]>([]);

  const [documentDraft, setDocumentDraft] = useState<DocumentDraft>(emptyDocument());
  const [documentFile, setDocumentFile] = useState<File | null>(null);

  const [section, setSection] = useState<Section>("druki");
  const [category, setCategory] = useState("");
  const [publication, setPublication] = useState<PublicationFilter>("all");
  const [search, setSearch] = useState("");
  const [pendingSearch, setPendingSearch] = useState("");

  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  const noAccess = !auth.loading && auth.user?.role !== "admin";

  async function loadContent() {
    setLoading(true);
    try {
      const [structureData, historyData, documentsData] = await Promise.all([
        fetchContent<{ items: StructureItem[] }>("/api/admin/content/structure"),
        fetchContent<{ items: HistoryItem[] }>("/api/admin/content/history"),
        fetchContent<{ items: ContentDocument[]; categories: string[] }>(`/api/admin/content/documents?section=${section}&publication=${publication}${category ? `&category=${encodeURIComponent(category)}` : ""}${search ? `&search=${encodeURIComponent(search)}` : ""}`),
      ]);
      setStructure(structureData.items);
      setHistory(historyData.items);
      setDocuments(documentsData.items);
      setCategories(documentsData.categories);
      setError("");
    } catch (error) {
      setError(message(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (auth.loading || auth.user?.role !== "admin") return;
    void loadContent();
  }, [auth.loading, auth.user?.role, section, category, publication, search]);

  const canSave = useMemo(() => !busy && !loading && auth.user?.role === "admin", [busy, loading, auth.user?.role]);

  async function saveStructure() {
    if (!canSave) return;
    setBusy(true);
    setStatus("");
    try {
      await fetchContent<{ ok: boolean }>("/api/admin/content/structure", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: structure.map((item, index) => ({
            organ: item.organ,
            position: item.position,
            competencies: item.competencies,
            sort_order: index + 1,
          })),
        }),
      });
      setStatus("Zapisano strukturę.");
      await loadContent();
    } catch (error) {
      setStatus(message(error));
    } finally {
      setBusy(false);
    }
  }

  async function saveHistory() {
    if (!canSave) return;
    setBusy(true);
    setStatus("");
    try {
      await fetchContent<{ ok: boolean }>("/api/admin/content/history", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: history.map((item, index) => ({
            year: item.year,
            title: item.title,
            text: item.text,
            sort_order: index + 1,
          })),
        }),
      });
      setStatus("Zapisano historię.");
      await loadContent();
    } catch (error) {
      setStatus(message(error));
    } finally {
      setBusy(false);
    }
  }

  async function submitDocument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave) return;
    setBusy(true);
    setStatus("");
    try {
      const formElement = event.currentTarget;
      const { id, section, ...metadata } = documentDraft;
      const form = new FormData();
      form.set("data", JSON.stringify({ ...metadata, section: section.toUpperCase() }));
      if (documentFile) form.set("file", documentFile);
      const path = id ? `/api/admin/content/documents/${id}` : "/api/admin/content/documents";
      await fetchContent(path, {
        method: id ? "PUT" : "POST",
        body: form,
      });
      formElement.reset();
      setDocumentDraft(emptyDocument());
      setDocumentFile(null);
      setStatus(id ? "Zapisano dokument." : "Dodano dokument.");
      await loadContent();
    } catch (error) {
      setStatus(message(error));
    } finally {
      setBusy(false);
    }
  }

  async function togglePublication(item: ContentDocument) {
    setBusy(true);
    setStatus("");
    try {
      await fetchContent(`/api/admin/content/documents/${item.id}/publication`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_published: !item.is_published }),
      });
      await loadContent();
      setStatus(item.is_published ? "Dokument wycofany." : "Dokument opublikowany.");
    } catch (error) {
      setStatus(message(error));
    } finally {
      setBusy(false);
    }
  }

  async function removeDocument(item: ContentDocument) {
    if (!confirm(`Usunąć dokument „${item.title}”?`)) return;
    setBusy(true);
    setStatus("");
    try {
      await fetchContent(`/api/admin/content/documents/${item.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      await loadContent();
      setStatus("Usunięto dokument.");
    } catch (error) {
      setStatus(message(error));
    } finally {
      setBusy(false);
    }
  }

  if (auth.loading || loading) return <section className="container py-5"><p>Wczytywanie panelu treści…</p></section>;
  if (noAccess) return <section className="container py-5"><p className="alert alert-danger">Ta sekcja jest dostępna tylko dla administratora.</p></section>;

  return <section className="container py-5">
    <h1 className="display-6 fw-semibold mb-4">Panel treści</h1>
    {error && <p className="alert alert-danger">{error}</p>}
    {status && <p className="alert alert-info">{status}</p>}

    <article className="card shadow-sm mb-4">
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-center mb-3"><h2 className="h4 mb-0">Struktura</h2><button className="btn btn-primary" onClick={() => void saveStructure()} disabled={!canSave}>Zapisz strukturę</button></div>
        <div className="vstack gap-3">{structure.map((item, index) => <div className="border rounded p-3" key={item.id + index}><div className="row g-2"><div className="col-md-4"><label className="form-label">Organ</label><input className="form-control" value={item.organ} onChange={event => setStructure(current => current.map((value, i) => i === index ? { ...value, organ: event.target.value } : value))} /></div><div className="col-md-4"><label className="form-label">Stanowisko</label><input className="form-control" value={item.position} onChange={event => setStructure(current => current.map((value, i) => i === index ? { ...value, position: event.target.value } : value))} /></div><div className="col-md-4 d-flex align-items-end justify-content-end"><button className="btn btn-outline-danger" onClick={() => setStructure(current => current.filter((_, i) => i !== index))} type="button">Usuń</button></div><div className="col-12"><label className="form-label">Kompetencje</label><textarea className="form-control" rows={3} value={item.competencies} onChange={event => setStructure(current => current.map((value, i) => i === index ? { ...value, competencies: event.target.value } : value))} /></div></div></div>)}</div>
        <button className="btn btn-outline-secondary mt-3" type="button" onClick={() => setStructure(current => [...current, emptyStructure()])}>Dodaj organ</button>
      </div>
    </article>

    <article className="card shadow-sm mb-4">
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-center mb-3"><h2 className="h4 mb-0">Historia</h2><button className="btn btn-primary" onClick={() => void saveHistory()} disabled={!canSave}>Zapisz historię</button></div>
        <div className="vstack gap-3">{history.map((item, index) => <div className="border rounded p-3" key={item.id + index}><div className="row g-2"><div className="col-md-3"><label className="form-label">Rok</label><input className="form-control" value={item.year} onChange={event => setHistory(current => current.map((value, i) => i === index ? { ...value, year: event.target.value } : value))} /></div><div className="col-md-7"><label className="form-label">Tytuł</label><input className="form-control" value={item.title} onChange={event => setHistory(current => current.map((value, i) => i === index ? { ...value, title: event.target.value } : value))} /></div><div className="col-md-2 d-flex align-items-end justify-content-end"><button className="btn btn-outline-danger" onClick={() => setHistory(current => current.filter((_, i) => i !== index))} type="button">Usuń</button></div><div className="col-12"><label className="form-label">Opis</label><textarea className="form-control" rows={3} value={item.text} onChange={event => setHistory(current => current.map((value, i) => i === index ? { ...value, text: event.target.value } : value))} /></div></div></div>)}</div>
        <button className="btn btn-outline-secondary mt-3" type="button" onClick={() => setHistory(current => [...current, emptyHistory()])}>Dodaj wpis</button>
      </div>
    </article>

    <article className="card shadow-sm mb-4">
      <div className="card-body">
        <h2 className="h4 mb-3">Druki i regulaminy</h2>
        <form className="row g-2 mb-3" onSubmit={event => { event.preventDefault(); setSearch(pendingSearch.trim()); }}>
          <div className="col-md-3"><label className="form-label">Sekcja</label><select className="form-select" value={section} onChange={event => setSection(event.target.value as Section)}><option value="druki">Druki</option><option value="regulaminy">Regulaminy</option></select></div>
          <div className="col-md-3"><label className="form-label">Kategoria</label><select className="form-select" value={category} onChange={event => setCategory(event.target.value)}><option value="">Wszystkie</option>{categories.map(value => <option value={value} key={value}>{value}</option>)}</select></div>
          <div className="col-md-3"><label className="form-label">Publikacja</label><select className="form-select" value={publication} onChange={event => setPublication(event.target.value as PublicationFilter)}><option value="all">Wszystkie</option><option value="published">Opublikowane</option><option value="hidden">Wycofane</option></select></div>
          <div className="col-md-3"><label className="form-label">Szukaj</label><input className="form-control" value={pendingSearch} onChange={event => setPendingSearch(event.target.value)} /></div>
          <div className="col-12 text-end"><button className="btn btn-outline-primary" type="submit">Filtruj</button></div>
        </form>

        <form key={documentDraft.id ?? "new"} className="border rounded p-3 mb-3" onSubmit={submitDocument} aria-labelledby="document-form-title">
          <h3 className="h5" id="document-form-title">{documentDraft.id ? "Edytuj dokument" : "Nowy dokument"}</h3>
          <div className="row g-2">
            <div className="col-md-3"><label className="form-label" htmlFor="document-section">Sekcja</label><select id="document-section" className="form-select" value={documentDraft.section} onChange={event => setDocumentDraft(value => ({ ...value, section: event.target.value as Section }))}><option value="druki">Druki</option><option value="regulaminy">Regulaminy</option></select></div>
            <div className="col-md-3"><label className="form-label" htmlFor="document-category">Kategoria</label><input id="document-category" className="form-control" value={documentDraft.category} onChange={event => setDocumentDraft(value => ({ ...value, category: event.target.value }))} required /></div>
            <div className="col-md-6"><label className="form-label" htmlFor="document-title">Nazwa dokumentu</label><input id="document-title" className="form-control" value={documentDraft.title} onChange={event => setDocumentDraft(value => ({ ...value, title: event.target.value }))} required /></div>
            <div className="col-12"><label className="form-label" htmlFor="document-purpose">Przeznaczenie</label><textarea id="document-purpose" className="form-control" rows={2} value={documentDraft.purpose} onChange={event => setDocumentDraft(value => ({ ...value, purpose: event.target.value }))} required /></div>
            <div className="col-md-6"><label className="form-label" htmlFor="document-file">Plik{documentDraft.id ? " (opcjonalnie, aby podmienić)" : ""}</label><input id="document-file" className="form-control" type="file" onChange={event => setDocumentFile(event.target.files?.[0] ?? null)} required={!documentDraft.id} /></div>
            <div className="col-md-3"><label className="form-label" htmlFor="document-publication">Publikacja</label><select id="document-publication" className="form-select" value={documentDraft.is_published ? "yes" : "no"} onChange={event => setDocumentDraft(value => ({ ...value, is_published: event.target.value === "yes" }))}><option value="yes">Opublikowany</option><option value="no">Wycofany</option></select></div>
            <div className="col-md-3 d-flex align-items-end justify-content-end gap-2"><button className="btn btn-primary" type="submit" disabled={busy}>{documentDraft.id ? "Zapisz" : "Dodaj"}</button>{documentDraft.id && <button className="btn btn-outline-secondary" type="button" onClick={() => { setDocumentDraft(emptyDocument()); setDocumentFile(null); }}>Anuluj edycję</button>}</div>
          </div>
        </form>

        <div className="table-responsive"><table className="table table-sm align-middle"><thead><tr><th>Nazwa</th><th>Kategoria</th><th>Plik</th><th>Status</th><th className="text-end">Akcje</th></tr></thead><tbody>{documents.map(item => <tr key={item.id}><td>{item.title}<div className="small text-secondary">{item.purpose}</div></td><td>{item.category}</td><td><a href={item.download_url} target="_blank" rel="noreferrer">{item.file_name}</a></td><td>{item.is_published ? <span className="badge text-bg-success">Opublikowany</span> : <span className="badge text-bg-secondary">Wycofany</span>}</td><td className="text-end"><div className="btn-group"><button className="btn btn-outline-primary btn-sm" type="button" onClick={() => { setDocumentDraft({ id: item.id, section: item.section === "REGULAMINY" ? "regulaminy" : "druki", category: item.category, title: item.title, purpose: item.purpose, is_published: item.is_published }); setDocumentFile(null); }}>Edytuj</button><button className="btn btn-outline-warning btn-sm" type="button" onClick={() => void togglePublication(item)}>{item.is_published ? "Wycofaj" : "Publikuj"}</button><button className="btn btn-outline-danger btn-sm" type="button" onClick={() => void removeDocument(item)}>Usuń</button></div></td></tr>)}</tbody></table></div>
      </div>
    </article>
  </section>;
}
