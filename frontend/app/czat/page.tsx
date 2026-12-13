import type { Metadata } from "next";
import { ResidentChat } from "@/components/resident-chat";

export const metadata: Metadata = { title: "Czat mieszkańców" };

export default function ChatPage() {
  return <ResidentChat />;
}
