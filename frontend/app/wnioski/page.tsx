import type { Metadata } from "next";
import { RequestsScreen } from "@/components/resident-requests";

export const metadata: Metadata = { title: "Moje wnioski" };

export default function RequestsPage() {
    return <RequestsScreen mode="resident" />;
}