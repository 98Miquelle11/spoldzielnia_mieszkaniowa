import type { Metadata } from "next";
import Link from "next/link";
import { ResidentRequests } from "@/components/resident-requests";

export const metadata: Metadata = {
  title: "Moje wnioski"
};

export default function RequestsPage() {
  return (
    <div className="container py-5">
      <Link href="/e-mieszkaniec">
        Powrót do E-mieszkańca
      </Link>

      <h1 className="my-4">Moje wnioski</h1>

      <ResidentRequests />
    </div>
  );
}