import type { Metadata } from "next";
import { RequestsScreen } from "@/components/resident-requests";

export const metadata: Metadata = { title: "Szczegóły wniosku" };

export default async function ResidentRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RequestsScreen mode="resident" id={id} />;
}
