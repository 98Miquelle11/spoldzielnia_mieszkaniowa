"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
    fetchRequest, formatRequestDate, requestApi, requestPath, requestTypes,
    statusLabels, statusTransitions, RequestError,
    type RequestDetails, type RequestList, type RequestMode, type RequestStatus,
} from "@/lib/requests";
import { useAuth } from "./auth";

const statusColors: Record<RequestStatus, string> = {
    submitted: "text-bg-secondary", in_progress: "text-bg-primary",
    closed: "text-bg-success", rejected: "text-bg-danger",
};

function StatusBadge({ status }: { status: RequestStatus }) {
    return <span className={ `badge ${statusColors[status]}` }> { statusLabels[status]} </span>;
}

function errorMessage(error: unknown) {
    return error instanceof RequestError ? error.message : "Nie udało się połączyć z serwerem.";
}

function useRequestData<T>(path: string) {
    const [data, setData] = useState<T>();
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);
    const [revision, setRevision] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        setError("");
        fetchRequest<T>(path, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]) })
            .then(result => { if (!controller.signal.aborted) setData(result); })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setData(undefined);
                    setError(errorMessage(error));
                }
            })
            .finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => controller.abort();
    }, [path, revision]);

    return { data, error, loading, reload: () => setRevision(value => value + 1) };
}

function RequestTable({ mode }: { mode: RequestMode }) {
    const [page, setPage] = useState(1);
    const { data, error, loading, reload } = useRequestData<RequestList>(`${requestApi(mode)}?page=${page}`);
    const admin = mode === "admin";
    if (loading) return <p role="status" > Wczytywanie wniosków…</p>;
    return <section aria - labelledby="request-list-heading" >
        <h2 id="request-list-heading" className = "h4 mb-3" > { admin? "Lista wniosków mieszkańców": "Złożone wnioski" } </h2>
    {
        error && <div className="alert alert-danger" role = "alert" >
        { error } < button type = "button" className = "btn btn-sm btn-outline-danger" onClick = { reload } > Spróbuj ponownie </button>
            </div>
    }
    {
        data && (data.items.length === 0 ? <p>Brak wniosków na tej stronie.</p> :
            < div className = "card table-responsive" >
                <table className="table table-hover align-middle mb-0" >
                    <thead><tr><th scope="col" > Temat wniosku < /th>{admin && <th scope="col">ID mieszkańca</th >} <th scope="col" > Data złożenia < /th><th scope="col">Status</th > </tr></thead >
                        <tbody>{
                            data.items.map(item => <tr key={ item.id } >
                                <th scope="row" > <Link className="text-break" href = {`${requestPath[mode]}/${item.id}`} > { item.subject } < /Link></th >
                    { admin && <td>{ item.user_id } </td>
}
<td><time dateTime={ item.created_at }> { formatRequestDate(item.created_at) } < /time></td >
    <td><StatusBadge status={ item.status } /></td >
        </tr>)}</tbody >
        </table>
        </div>
    )}
{
    (page > 1 || data?.pagination.has_more) && <nav aria - label="Strony listy wniosków" className = "d-flex align-items-center gap-3 mt-3" >
        <button className="btn btn-outline-secondary" type = "button" disabled = { page === 1
} onClick = {() => setPage(current => current - 1)}> Poprzednia </button>
    < span > Strona { page } </span>
        < button className = "btn btn-outline-secondary" type = "button" disabled = {!data?.pagination.has_more} onClick = {() => setPage(current => current + 1)}> Następna </button>
            </nav>}
</section>;
}

function RequestDetail({ mode, id }: { mode: RequestMode; id: string }) {
    const path = `${requestApi(mode)}/${encodeURIComponent(id)}`;
    const { data, error, loading, reload } = useRequestData<RequestDetails>(path);
    const [busy, setBusy] = useState(false);
    const [updateError, setUpdateError] = useState("");
    const [notice, setNotice] = useState("");

    async function updateStatus(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const status = new FormData(event.currentTarget).get("status");
        if (busy || !status) return;
        setBusy(true);
        setNotice("");
        setUpdateError("");
        try {
            await fetchRequest(`${path}/status`, {
                method: "PATCH", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status }), signal: AbortSignal.timeout(15000),
            });
            setNotice("Status został zapisany.");
            reload();
        } catch (error) {
            setUpdateError(errorMessage(error));
            if (error instanceof RequestError && error.status === 409) reload();
        } finally {
            setBusy(false);
        }
    }

    if (loading) return <p role="status" > Wczytywanie wniosku…</p>;
    if (!data) return <div className="alert alert-danger" role = "alert" >
    { error } < button type = "button" className = "btn btn-sm btn-outline-danger" onClick = { reload } > Spróbuj ponownie </button>
        </div>;

    const admin = mode === "admin";
    const next = statusTransitions[data.status];
    return <>
        <article className="card shadow-sm mb-4" >
            <div className="card-body p-4" >
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3" >
                    <h2 className="h4 text-break mb-0" > { data.subject } < /h2><StatusBadge status={data.status} / >
                        </div>
                        < dl className = "row mb-3" >
                            <dt className="col-sm-4" > Numer wniosku < /dt><dd className="col-sm-8">{data.id}</dd >
                            { admin && <><dt className="col-sm-4" > ID mieszkańca < /dt><dd className="col-sm-8">{data.user_id}</dd > </>
}
<dt className="col-sm-4" > Typ sprawy < /dt><dd className="col-sm-8">{Object.hasOwn(requestTypes, data.type) ? requestTypes[data.type] : data.type}</dd >
    <dt className="col-sm-4" > Data złożenia < /dt><dd className="col-sm-8"><time dateTime={data.created_at}>{formatRequestDate(data.created_at)}</time > </dd>
{
    data.signature_simulated_at && <>
        <dt className="col-sm-4" > Symulacja podpisu < /dt><dd className="col-sm-8"><time dateTime={data.signature_simulated_at}>{formatRequestDate(data.signature_simulated_at)}</time > </dd>
            </>
}
</dl>
    < h3 className = "h5" > Opis </h3>
        < p className = "text-break mb-0" style = {{ whiteSpace: "pre-wrap" }}> { data.description } </p>
            </div>
            </article>
{
    admin && <section className="card mb-4" >
        <div className="card-body p-4" >
            <h3 className="h5" > Zmiana statusu </h3>
    { notice && <p className="alert alert-success" role = "status" > { notice } </p> }
    { updateError && <p className="alert alert-danger" role = "alert" > { updateError } </p> }
    {
        next.length === 0 ? <p className="mb-0" > Wniosek ma status końcowy.</p> :
            < form onSubmit = { updateStatus } key = { data.status } >
                <fieldset disabled={ busy }>
                    <label className="form-label" htmlFor = "next-status" > Nowy status </label>
                        < div className = "d-flex flex-wrap gap-2" >
                            <select className="form-select w-auto" id = "next-status" name = "status" defaultValue = "" required >
                                <option value="" disabled > Wybierz status </option>
        { next.map(status => <option key={ status } value = { status } > { statusLabels[status]} </option>) }
        </select>
            < button className = "btn btn-primary" type = "submit" > { busy? "Zapisywanie…": "Zapisz status" } </button>
                </div>
                </fieldset>
                </form>
    }
    </div>
        </section>
}
<section className="mb-4" >
    <h3 className="h5" > Załączniki </h3>
{
    data.attachments.length === 0 ? <p>Brak załączników.</p> :
        < ul className = "list-group" > {
            data.attachments.map(file => <li className="list-group-item" key = { file.id } >
                <a className="text-break" href = {`/api/requests/${data.id}/attachments/${file.id}`} download > Pobierz { file.filename } </a>
                    < /li>)}</ul >
      }
</section>
    < section >
    <h3 className="h5" > Historia statusów </h3>
        < ol className = "list-group list-group-numbered" >
        {
            data.history.map((change, index) => <li key={ index } className = "list-group-item" >
                <StatusBadge status={ change.status } /> <time className="ms-2" dateTime = { change.created_at } > { formatRequestDate(change.created_at)
        } </time>
{ admin && <span className="ms-2 small text-body-secondary" > ID konta { change.changed_by } </span> }
</li>)}
</ol>
    </section>
    </>;
}

export function RequestsScreen({ mode, id }: { mode: RequestMode; id?: string }) {
    const { user, loading, error } = useAuth();
    const admin = mode === "admin";
    const title = admin ? "Obsługa wniosków" : "Moje wnioski";

    return <section className="container py-5" >
    { id && <Link className="d-inline-block mb-3" href = { requestPath[mode]} > Wróć do listy wniosków </Link>}
<h1 className="display-6 fw-semibold mb-4" > { id? "Szczegóły wniosku": title } </h1>
{
    loading ? <p role="status" > Sprawdzanie sesji…</p>
      : error ? <p role="alert" > { error } </p>
      : !user ? <Link className="btn btn-primary" href = "/login" > Zaloguj się, aby zobaczyć wnioski </Link>
      : user.role !== (admin ? "admin" : "mieszkaniec") ? (
        !admin && !id ? <Link className= "btn btn-primary" href = { requestPath.admin } > Przejdź do obsługi wniosków </Link>
          : <p className="alert alert-warning" role = "alert" > Brak uprawnień do tej strony.</p>
    ) : id ? <RequestDetail key={ `${mode}:${user.id}:${id}` } mode = { mode } id = { id } />
      : <div key={ `${mode}:${user.id}` }>
        {!admin && <Link className="btn btn-primary mb-4" href = "/wnioski/nowy" > Złóż nowy wniosek </Link>
}
<RequestTable mode={ mode } />
    </div>}
</section>;
}
