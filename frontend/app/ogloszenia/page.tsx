import type { Metadata } from "next";
import { AdminAnnouncements } from "@/components/admin-announcements";

export const metadata: Metadata = { title: "Panel ogłoszeń" };

export default function AdminAnnouncementsPage() {
  return <AdminAnnouncements />;
}
