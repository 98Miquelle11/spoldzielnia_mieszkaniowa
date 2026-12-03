import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "E-mieszkaniec"
};

export default function ResidentPage() {
  return (
    <div className="container py-5">
      <h1 className="mb-4">E-mieszkaniec</h1>

      <p className="mb-4">
        Załatwiaj sprawy związane ze spółdzielnią
        mieszkaniową przez Internet.
      </p>

      <div className="row g-4">
        <div className="col-md-6">
          <div className="card shadow-sm h-100">
            <div className="card-body p-4">
              <h2 className="h4">Złóż wniosek</h2>

              <p>
                Wypełnij formularz, dodaj załączniki
                i prześlij wniosek do spółdzielni.
              </p>

              <Link
                href="/wnioski/nowy"
                className="btn btn-primary"
              >
                Złóż nowy wniosek
              </Link>
            </div>
          </div>
        </div>

        <div className="col-md-6">
          <div className="card shadow-sm h-100">
            <div className="card-body p-4">
              <h2 className="h4">Moje wnioski</h2>

              <p>
                Przeglądaj złożone wnioski
                i sprawdzaj ich aktualne statusy.
              </p>

              <Link
                href="/wnioski"
                className="btn btn-primary"
              >
                Przejdź do moich wniosków
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}