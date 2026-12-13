import type { Metadata } from "next";
import { AdminInvestments } from "@/components/admin-investments";

export const metadata: Metadata = { title: "Zarządzanie inwestycjami" };

export default function AdminInvestmentsPage() {
  return <AdminInvestments />;
}
