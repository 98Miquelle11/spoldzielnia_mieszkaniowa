import type { Metadata } from "next";
import { RequestsScreen } from "@/components/resident-requests";

export const metadata: Metadata = { title: "Obsługa wniosków" };

export default function AdminRequestsPage() {
  return <RequestsScreen mode="admin" />;
}
