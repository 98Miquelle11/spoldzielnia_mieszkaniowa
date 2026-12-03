import type { Metadata } from "next";
import Link from "next/link";
import { RequestForm } from "@/components/request-form";

export const metadata: Metadata = {
  title: "Nowy wniosek"
};

export default function NewRequestPage() {
  return (
    <div className="container py-5">
      <Link href="/e-mieszkaniec">
        Powrót do E-mieszkańca
      </Link>

      <h1 className="my-4">Nowy wniosek</h1>

      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="card shadow-sm">
            <div className="card-body p-4">
              <RequestForm />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}