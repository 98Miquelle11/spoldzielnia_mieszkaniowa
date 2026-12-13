import type { Metadata } from "next";
import { AdminChat } from "@/components/admin-chat";

export const metadata: Metadata = { title: "Moderacja czatu" };

export default function AdminChatPage() {
  return <AdminChat />;
}
