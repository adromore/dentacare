import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { getDoctors, getServices } from "@/server/queries";
import { BookingWizard } from "@/components/screens/booking-wizard";

const param = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.booking.title };
}

export default async function BookingPage({ searchParams }: PageProps<"/booking">) {
  const sp = await searchParams;
  const { locale } = await getI18n();
  const [services, doctors] = await Promise.all([getServices(locale), getDoctors(locale)]);
  return (
    <div className="mx-auto max-w-xl sm:pt-6">
      <BookingWizard
        key={`${param(sp.service)}-${param(sp.doctor)}-${param(sp.reschedule)}`}
        services={services}
        doctors={doctors}
        base=""
        stickyTop="top-16"
        initial={{ serviceSlug: param(sp.service), doctorId: param(sp.doctor), rescheduleId: param(sp.reschedule) }}
      />
    </div>
  );
}
