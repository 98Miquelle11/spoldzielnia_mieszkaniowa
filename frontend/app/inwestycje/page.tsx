import type { Metadata } from "next";
import { PublicInvestments } from "@/components/public-investments";
import { parseStatusFilter } from "@/lib/investments";

export const metadata: Metadata = { title: "Inwestycje" };

export default async function InvestmentsPage({ searchParams }: {
  searchParams: Promise<{ status?: string | string[] }>;
}) {
  const { status } = await searchParams;
  const selected = Array.isArray(status) ? null : parseStatusFilter(status);
  // key resetuje numer strony przy zmianie filtra
  return <PublicInvestments key={selected ?? "invalid"} status={selected} />;
}
