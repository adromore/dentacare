import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { PageHero } from "@/components/layout/page-hero";
import { ConsultationForm } from "@/components/screens/consultation-form";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.consultation.title, description: t.consultation.subtitle };
}

export default async function ConsultationPage() {
  const { t } = await getI18n();
  return (
    <>
      <PageHero title={t.consultation.title} />
      <div className="mx-auto max-w-xl px-4 pb-8">
        <ConsultationForm base="" />
      </div>
    </>
  );
}
