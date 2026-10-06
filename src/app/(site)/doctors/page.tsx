import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { getDoctors } from "@/server/queries";
import { PageHero } from "@/components/layout/page-hero";
import { DoctorRow, DoctorTile } from "@/components/screens/doctor-card";
import { EmptyState } from "@/components/ui/misc";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.doctors.title, description: t.home.doctorsText };
}

export default async function DoctorsPage() {
  const { locale, t } = await getI18n();
  const doctors = await getDoctors(locale);
  if (!doctors.length) return <EmptyState title={t.doctors.empty} className="py-20" />;
  return (
    <>
      <PageHero title={t.doctors.title} text={t.home.doctorsText} />
      <div className="mx-auto max-w-6xl px-4">
        {/* Phones: compact rows like the Mini App; larger screens: tiles */}
        <div className="space-y-3 sm:hidden">
          {doctors.map((d) => (
            <DoctorRow key={d.id} doctor={d} base="" />
          ))}
        </div>
        <div className="hidden gap-4 sm:grid sm:grid-cols-2 lg:grid-cols-4">
          {doctors.map((d) => (
            <DoctorTile key={d.id} doctor={d} base="" />
          ))}
        </div>
      </div>
    </>
  );
}
