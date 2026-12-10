import type { Metadata } from "next";
import { PublicCalendar } from "@/components/public-calendar";

export const metadata: Metadata = {
  title: "Kalendarz",
};

export default function CalendarPage() {
  return <PublicCalendar />;
}