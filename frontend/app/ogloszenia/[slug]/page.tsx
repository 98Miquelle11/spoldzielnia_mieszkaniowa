import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicAnnouncementDetail, publicAnnouncementTitle } from "@/components/public-announcement-detail";

type Props = { params: Promise<{ slug: string }> };

async function announcementPath(params: Props["params"]) {
  const { slug } = await params;
  if (slug === "." || slug === "..") notFound();
  return encodeURIComponent(slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: await publicAnnouncementTitle(await announcementPath(params)) };
}

export default async function AnnouncementPage({ params }: Props) {
  return <PublicAnnouncementDetail path={await announcementPath(params)} />;
}
