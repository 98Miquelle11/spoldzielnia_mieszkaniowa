"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

type Field = "name" | "email" | "subject" | "message";
type Errors = Partial<Record<Field, string>>;

type ApiErrorPayload = {
  error?: unknown;
  fields?: unknown;
};

export function ContactForm() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Errors>({});

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setFieldErrors({});
    setPending(true);

    const form = event.currentTarget;
    const fields = new FormData(form);
    const payload = {
      name: String(fields.get("name") ?? "").trim(),
      email: String(fields.get("email") ?? "").trim(),
      subject: String(fields.get("subject") ?? "").trim(),
      message: String(fields.get("message") ?? "").trim(),
    };

    if (Array.from(payload.message).length > 5000) {
      setFieldErrors({ message: "Treść wiadomości może mieć maksymalnie 5000 znaków." });
      setError("Popraw pola formularza.");
      setPending(false);
      return;
    }

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify(payload),
      });

      let data: ApiErrorPayload = {};
      try {
        data = await response.json() as ApiErrorPayload;
      } catch {
        data = {};
      }

      if (!response.ok) {
        const errors: Errors = {};
        if (typeof data.fields === "object" && data.fields !== null) {
          for (const [key, value] of Object.entries(data.fields as Record<string, unknown>)) {
            if ((key === "name" || key === "email" || key === "subject" || key === "message") && typeof value === "string") {
              errors[key] = value;
            }
          }
        }
        setFieldErrors(errors);
        setError(typeof data.error === "string" ? data.error : "Nie udało się wysłać wiadomości.");
        return;
      }

      form.reset();
      setSuccess("Dziękujemy. Wiadomość została wysłana do administracji.");
    } catch {
      setError("Nie można połączyć się z serwerem. Spróbuj ponownie.");
    } finally {
      setPending(false);
    }
  }

  return <section className="container py-5">
    <nav aria-label="Okruszki"><ol className="breadcrumb small"><li className="breadcrumb-item"><Link href="/">Strona główna</Link></li><li className="breadcrumb-item active" aria-current="page">Kontakt</li></ol></nav>
    <header className="placeholder-card p-4 p-md-5 mt-3 mb-4"><h1 className="display-6 fw-semibold">Kontakt</h1><p className="lead text-secondary mb-0">Napisz do administracji osiedla przez formularz kontaktowy.</p></header>
    
    <div className="row g-4 mb-4">
    <div className="col-md-6">
      <article className="card h-100 shadow-sm">
        <div className="card-body p-4">

          <h2 className="h4 mb-3">
            Dane kontaktowe
          </h2>

          <p className="fw-semibold">
            Spółdzielnia Mieszkaniowa Mirmiłowo
          </p>

          <address>
            ul. Osiedlowa 12<br />
            00-000 Mirmiłowo
          </address>

          <p>
            <strong>Telefon:</strong><br />
            +48 000 000 000
          </p>

          <p>
            <strong>Adres e-mail:</strong><br />
            kontakt@mirmilowo.example
          </p>

          <p className="small text-secondary mb-0">
            Dane kontaktowe mają charakter demonstracyjny.
          </p>

        </div>
      </article>
    </div>

    <div className="col-md-6">
      <article className="card h-100 shadow-sm">
        <div className="card-body p-4">

          <h2 className="h4 mb-3">
            Godziny pracy administracji
          </h2>

          <table className="table table-sm mb-0">
            <tbody>
              <tr>
                <th scope="row">Poniedziałek</th>
                <td>08:00 – 16:00</td>
              </tr>
              <tr>
                <th scope="row">Wtorek</th>
                <td>08:00 – 16:00</td>
              </tr>
              <tr>
                <th scope="row">Środa</th>
                <td>08:00 – 18:00</td>
              </tr>
              <tr>
                <th scope="row">Czwartek</th>
                <td>08:00 – 16:00</td>
              </tr>
              <tr>
                <th scope="row">Piątek</th>
                <td>08:00 – 14:00</td>
              </tr>
              <tr>
                <th scope="row">Sobota</th>
                <td>Nieczynne</td>
              </tr>
              <tr>
                <th scope="row">Niedziela</th>
                <td>Nieczynne</td>
              </tr>
            </tbody>
          </table>

        </div>
      </article>
    </div>
    
  </div>
    <div className="row justify-content-center"><div className="col-lg-8"><div className="card shadow-sm"><div className="card-body p-4 p-md-5"><form onSubmit={submit} noValidate aria-busy={pending}>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {success && <div className="alert alert-success" role="status">{success}</div>}
      <div className="mb-3"><label htmlFor="contact-name" className="form-label">Imię i nazwisko</label><input id="contact-name" name="name" className={`form-control${fieldErrors.name ? " is-invalid" : ""}`} maxLength={120} required disabled={pending} />{fieldErrors.name && <div className="invalid-feedback">{fieldErrors.name}</div>}</div>
      <div className="mb-3"><label htmlFor="contact-email" className="form-label">Adres e-mail</label><input id="contact-email" type="email" name="email" className={`form-control${fieldErrors.email ? " is-invalid" : ""}`} maxLength={254} required disabled={pending} />{fieldErrors.email && <div className="invalid-feedback">{fieldErrors.email}</div>}</div>
      <div className="mb-3"><label htmlFor="contact-subject" className="form-label">Temat</label><input id="contact-subject" name="subject" className={`form-control${fieldErrors.subject ? " is-invalid" : ""}`} maxLength={200} required disabled={pending} />{fieldErrors.subject && <div className="invalid-feedback">{fieldErrors.subject}</div>}</div>
      <div className="mb-4"><label htmlFor="contact-message" className="form-label">Treść wiadomości</label><textarea id="contact-message" name="message" className={`form-control${fieldErrors.message ? " is-invalid" : ""}`} rows={6} required disabled={pending} />{fieldErrors.message && <div className="invalid-feedback">{fieldErrors.message}</div>}</div>
      <div className="d-flex flex-wrap gap-2"><button type="submit" className="btn btn-primary" disabled={pending}>{pending ? "Wysyłanie…" : "Wyślij wiadomość"}</button><Link href="/" className="btn btn-outline-secondary">Wróć na stronę główną</Link></div>
    </form></div></div></div></div>
  </section>;
}
