import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { getServices } from "@/server/queries";
import { PageHero } from "@/components/layout/page-hero";
import { ServicesBrowser } from "@/components/screens/service-card";
import { EmptyState } from "@/components/ui/misc";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.services.title, description: t.home.servicesText };
}

export default async function ServicesPage() {
  const { locale, t } = await getI18n();
  const services = await getServices(locale);
  return (
    <>
      <PageHero title={t.services.title} text={t.home.servicesText} />
      <div className="mx-auto max-w-6xl px-4">
        {services.length ? <ServicesBrowser services={services} base="" /> : <EmptyState title={t.services.empty} />}
      </div>
    </>
  );
}
