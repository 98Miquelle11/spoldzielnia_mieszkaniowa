import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicAnnouncementDetail, publicAnnouncementTitle } from "@/components/public-announcement-detail";

type Props = { params: Promise<{ id: string }> };

async function announcementPath(params: Props["params"]) {
  const { id } = await params;
  if (!/^[0-9]+$/.test(id)) notFound();
  return `id/${encodeURIComponent(id)}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: await publicAnnouncementTitle(await announcementPath(params)) };
}

export default async function AnnouncementByIDPage({ params }: Props) {
  return <PublicAnnouncementDetail path={await announcementPath(params)} />;
}
