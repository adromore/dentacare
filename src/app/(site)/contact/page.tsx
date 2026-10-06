import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { getSettings, toClinicInfo } from "@/server/settings";
import { PageHero } from "@/components/layout/page-hero";
import { ContactActions, ContactList, MapEmbed } from "@/components/screens/contact-card";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.contact.title };
}

export default async function ContactPage() {
  const { locale, t } = await getI18n();
  const clinic = toClinicInfo(await getSettings(), locale);
  return (
    <>
      <PageHero title={t.contact.title} text={t.home.contactTitle} />
      <div className="mx-auto grid max-w-6xl gap-4 px-4 lg:grid-cols-[1fr_1.4fr]">
        <div className="card p-6">
          <ContactList clinic={clinic} />
          <ContactActions clinic={clinic} className="mt-6" />
        </div>
        <MapEmbed clinic={clinic} className="min-h-96" />
      </div>
    </>
  );
}
