import { notFound } from "next/navigation";
import { PublicAnnouncementDetail } from "@/components/public-announcement-detail";

export default async function AnnouncementPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug === "." || slug === "..") notFound();
  return <PublicAnnouncementDetail path={encodeURIComponent(slug)} />;
}
