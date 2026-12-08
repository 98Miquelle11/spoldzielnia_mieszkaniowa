import type { Metadata } from "next";
import { AdminMessages } from "@/components/admin-messages";

export const metadata: Metadata = { title: "Wiadomości kontaktowe" };

export default function AdminMessagesPage() {
  return <AdminMessages />;
}
