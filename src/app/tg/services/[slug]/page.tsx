import { notFound } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { getServiceDetail } from "@/server/queries";
import { ServiceDetail } from "@/components/screens/service-detail";

export default async function MiniServiceDetail({ params }: PageProps<"/tg/services/[slug]">) {
  const { slug } = await params;
  const { locale } = await getI18n();
  const data = await getServiceDetail(slug, locale);
  if (!data) notFound();
  return <ServiceDetail service={data.service} doctors={data.doctors} base="/tg" />;
}
