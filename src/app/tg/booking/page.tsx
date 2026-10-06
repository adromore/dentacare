import { getI18n } from "@/i18n/server";
import { getDoctors, getServices } from "@/server/queries";
import { BookingWizard } from "@/components/screens/booking-wizard";

const param = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

export default async function MiniBooking({ searchParams }: PageProps<"/tg/booking">) {
  const sp = await searchParams;
  const { locale } = await getI18n();
  const [services, doctors] = await Promise.all([getServices(locale), getDoctors(locale)]);
  return (
    <BookingWizard
      key={`${param(sp.service)}-${param(sp.doctor)}-${param(sp.reschedule)}`}
      services={services}
      doctors={doctors}
      base="/tg"
      initial={{ serviceSlug: param(sp.service), doctorId: param(sp.doctor), rescheduleId: param(sp.reschedule) }}
    />
  );
}
