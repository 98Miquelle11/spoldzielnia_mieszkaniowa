import type { Metadata } from "next";
import { RegisterForm } from "@/components/register-form";

export const metadata: Metadata = { title: "Rejestracja" };

export default function Register() {
  return <div className="container py-5"><div className="row justify-content-center"><div className="col-md-6"><div className="card shadow-sm"><div className="card-body p-4">
    <h1 className="h2 card-title mb-4">Rejestracja mieszkańca</h1><RegisterForm />
  </div></div></div></div></div>;
}