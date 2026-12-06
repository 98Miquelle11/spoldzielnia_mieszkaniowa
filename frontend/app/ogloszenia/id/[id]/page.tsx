import { notFound } from "next/navigation";
import { PublicAnnouncementDetail } from "@/components/public-announcement-detail";

export default async function AnnouncementByIDPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9]+$/.test(id)) notFound();
  return <PublicAnnouncementDetail path={`id/${encodeURIComponent(id)}`} />;
}
