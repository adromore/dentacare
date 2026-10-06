import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { getServiceDetail } from "@/server/queries";
import { ServiceDetail } from "@/components/screens/service-detail";

export async function generateMetadata({ params }: PageProps<"/services/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { locale } = await getI18n();
  const data = await getServiceDetail(slug, locale);
  if (!data) return {};
  return {
    title: data.service.name,
    description: data.service.description || data.service.shortDescription,
    openGraph: { images: data.service.imageUrl ? [data.service.imageUrl] : undefined },
  };
}

export default async function ServicePage({ params }: PageProps<"/services/[slug]">) {
  const { slug } = await params;
  const { locale } = await getI18n();
  const data = await getServiceDetail(slug, locale);
  if (!data) notFound();
  return <ServiceDetail service={data.service} doctors={data.doctors} base="" layout="web" />;
}
