"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { authRequest, useAuth } from "./auth";

export function RegisterForm() {
  const { user, loading } = useAuth();

  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [registered, setRegistered] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const form = event.currentTarget;
    const fields = new FormData(form);

    const email = String(fields.get("email")).trim();
    const password = String(fields.get("password"));
    const confirmPassword = String(fields.get("confirmPassword"));

    if (password !== confirmPassword) {
      setError("Podane hasła nie są identyczne.");
      return;
    }

    const passwordBytes = new TextEncoder().encode(password).length;

    if (passwordBytes < 12 || passwordBytes > 72) {
      setError("Hasło musi zawierać od 12 do 72 bajtów.");
      return;
    }

    setPending(true);

    try {
      const result = await authRequest("register", {
        email,
        password,
      });

      if (result.status !== "pending") {
        throw new Error("Nieprawidłowa odpowiedź serwera.");
      }

      form.reset();
      setRegistered(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Nie udało się utworzyć konta."
      );
    } finally {
      setPending(false);
    }
  }

  if (loading) {
    return <p>Sprawdzanie sesji...</p>;
  }

  if (user) {
    return (
      <>
        <p>Jesteś zalogowany jako {user.email}.</p>
        <Link className="btn btn-primary" href="/">
          Przejdź na stronę główną
        </Link>
      </>
    );
  }

  if (registered) {
    return (
      <>
        <div className="alert alert-success" role="status">
          <h2 className="h5">Konto zostało utworzone.</h2>
          <p className="mb-0">
            Twoje konto oczekuje na zatwierdzenie przez
            administratora. Po akceptacji będziesz mógł
            się zalogować.
          </p>
        </div>

        <Link className="btn btn-primary w-100" href="/login">
          Przejdź do logowania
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

      <div className="mb-3">
        <label htmlFor="email" className="form-label">
          Adres e-mail
        </label>
        <input
          type="email"
          className="form-control"
          id="email"
          name="email"
          autoComplete="email"
          maxLength={254}
          required
          disabled={pending}
        />
      </div>

      <div className="mb-3">
        <label htmlFor="password" className="form-label">
          Hasło
        </label>
        <input
          type="password"
          className="form-control"
          id="password"
          name="password"
          autoComplete="new-password"
          required
          disabled={pending}
        />
        <div className="form-text">
          Hasło musi zawierać od 12 do 72 bajtów.
        </div>
      </div>

      <div className="mb-4">
        <label htmlFor="confirmPassword" className="form-label">
          Powtórz hasło
        </label>
        <input
          type="password"
          className="form-control"
          id="confirmPassword"
          name="confirmPassword"
          autoComplete="new-password"
          required
          disabled={pending}
        />
      </div>

      <button
        type="submit"
        className="btn btn-primary w-100"
        disabled={pending || loading}
      >
        {pending ? "Rejestrowanie…" : "Zarejestruj się"}
      </button>

      <p className="mt-3 mb-0 text-center">
        Masz już konto?{" "}
        <Link href="/login">Zaloguj się</Link>
      </p>
    </form>
  );
}