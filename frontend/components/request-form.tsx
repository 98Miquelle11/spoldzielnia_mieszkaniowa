"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useAuth } from "./auth";
import {
  createRequest,
  MAX_ATTACHMENTS,
  MAX_FILE_SIZE,
  requestTypes, statusLabels,
} from "@/lib/requests";

export function RequestForm() {
  const { user, loading } = useAuth();

  const [files, setFiles] = useState<File[]>([]);
  const [signed, setSigned] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [fileError, setFileError] = useState("");
  const [success, setSuccess] = useState<Awaited<ReturnType<typeof createRequest>> | null>(null);

  function validateFiles(selected: File[]) {
    if (selected.length > MAX_ATTACHMENTS) {
      return "Możesz dodać maksymalnie 3 załączniki.";
    }

    for (const file of selected) {
      if (file.size > MAX_FILE_SIZE) {
        return `Plik ${file.name} przekracza limit 5 MiB.`;
      }

      if (!/\.(pdf|png|jpe?g)$/i.test(file.name)) {
        return `Niedozwolony format pliku: ${file.name}.`;
      }
    }

    return "";
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess(null);

    const form = event.currentTarget;
    const fields = new FormData(form);

    const type = String(fields.get("type"));
    const subject = String(fields.get("subject")).trim();
    const description = String(fields.get("description")).trim();

    if (!subject || !description) {
      setError("Uzupełnij temat oraz treść wniosku.");
      return;
    }

    if (Array.from(description).length > 5000) {
      setError("Podaj opis o długości do 5000 znaków.");
      return;
    }

    const validationError = validateFiles(files);

    if (fileError || validationError) {
      setError(fileError || validationError);
      return;
    }

    setPending(true);

    try {
      const result = await createRequest(
        {
          type,
          subject,
          description,
          signature_simulated: signed,
        },
        files
      );

      setSuccess(result);

      form.reset();
      setFiles([]);
      setSigned(false);
      setFileError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Nie udało się wysłać wniosku."
      );
    } finally {
      setPending(false);
    }
  }

  if (loading) {
    return <p>Sprawdzanie sesji...</p>;
  }

  if (!user || user.role !== "mieszkaniec") {
    return (
      <>
        <div className="alert alert-warning">
          Formularz jest dostępny wyłącznie dla
          zalogowanych mieszkańców.
        </div>

        <Link
          href={user ? "/e-mieszkaniec" : "/login"}
          className="btn btn-primary"
        >
          {user ? "Wróć" : "Przejdź do logowania"}
        </Link>
      </>
    );
  }

  return (
    <form onSubmit={submit} aria-busy={pending}>
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="alert alert-success" role="status">
          <p>Wniosek nr {success.id} został wysłany. Status: {statusLabels[success.status]}.</p>
          <Link href={`/wnioski/${success.id}`}>Otwórz szczegóły wniosku</Link>
        </div>
      )}

      <fieldset disabled={pending}>
        <div className="mb-3">
          <label htmlFor="type" className="form-label">
            Rodzaj wniosku
          </label>

          <select
            id="type"
            name="type"
            className="form-select"
            required
          >
            {Object.entries(requestTypes).map(([type, label]) => <option value={type} key={type}>{label}</option>)}
          </select>
        </div>

        <div className="mb-3">
          <label htmlFor="subject" className="form-label">
            Temat wniosku
          </label>

          <input
            id="subject"
            name="subject"
            type="text"
            className="form-control"
            placeholder="Np. Naprawa oświetlenia"
            maxLength={200}
            required
          />
        </div>

        <div className="mb-4">
          <label htmlFor="description" className="form-label">
            Treść wniosku
          </label>

          <textarea
            id="description"
            name="description"
            className="form-control"
            rows={6}
            placeholder="Opisz sprawę, z którą zwracasz się do spółdzielni."
            required
          />
        </div>

        <div className="mb-4">
          <label htmlFor="attachments" className="form-label">
            Załączniki
          </label>

          <input
            id="attachments"
            type="file"
            className={`form-control${fileError ? " is-invalid" : ""}`}
            multiple
            accept=".pdf,.png,.jpg,.jpeg"
            onChange={event => {
              const selected = Array.from(
                event.target.files ?? []
              );

              const validationError = validateFiles(selected);

              setFileError(validationError);
              setFiles(selected);
            }}
          />

          <div className="form-text">
            Dozwolone formaty: PDF, PNG, JPEG.
            Maksymalnie 3 pliki po 5 MiB.
          </div>

          {fileError && (
            <div className="invalid-feedback">
              {fileError}
            </div>
          )}

          {files.length > 0 && (
            <div className="mt-3">
              <p className="fw-semibold">
                Wybrane załączniki ({files.length}):
              </p>

              <ul className="list-group">
                {files.map((file, index) => (
                  <li
                    key={`${file.name}-${index}`}
                    className="list-group-item d-flex justify-content-between align-items-center"
                  >
                    <span>{file.name}</span>

                    <small className="text-secondary">
                      {(file.size / 1024).toFixed(1)} KB
                    </small>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="border rounded p-3 mb-4">
          <h2 className="h5">
            Symulacja podpisu elektronicznego
          </h2>

          <p className="text-secondary">
            Podpis ma charakter demonstracyjny i nie
            stanowi rzeczywistego podpisu elektronicznego.
          </p>

          <div className="form-check">
            <input
              id="signature"
              type="checkbox"
              className="form-check-input"
              checked={signed}
              onChange={event =>
                setSigned(event.target.checked)
              }
            />

            <label
              htmlFor="signature"
              className="form-check-label"
            >
              Symuluję podpisanie wniosku
            </label>
          </div>

          {signed && (
            <div className="alert alert-success mt-3 mb-0">
              Symulacja podpisu została zaznaczona.
            </div>
          )}
        </div>

        <div className="d-flex flex-wrap gap-2">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={pending || Boolean(fileError)}
          >
            {pending ? "Wysyłanie…" : "Wyślij wniosek"}
          </button>

          <Link
            href="/e-mieszkaniec"
            className="btn btn-outline-secondary"
          >
            Anuluj
          </Link>
        </div>
      </fieldset>
    </form>
  );
}