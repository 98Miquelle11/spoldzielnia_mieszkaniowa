import type { Metadata } from "next";
import { RequestsScreen } from "@/components/resident-requests";

export const metadata: Metadata = { title: "Obsługa wniosku" };

export default async function AdminRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RequestsScreen mode="admin" id={id} />;
}
