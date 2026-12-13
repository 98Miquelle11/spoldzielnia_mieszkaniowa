import type { Metadata } from "next";
import { PublicInvestmentDetails } from "@/components/public-investments";

export const metadata: Metadata = { title: "Szczegóły inwestycji" };

export default async function InvestmentDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PublicInvestmentDetails id={id} />;
}
