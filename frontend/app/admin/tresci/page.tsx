import type { Metadata } from "next";
import { AdminContent } from "@/components/admin-content";

export const metadata: Metadata = { title: "Panel treści" };

export default function AdminContentPage() {
  return <AdminContent />;
}
