import { getI18n } from "@/i18n/server";
import { getDoctors } from "@/server/queries";
import { ScreenHeader } from "@/components/layout/screen-header";
import { DoctorRow } from "@/components/screens/doctor-card";
import { EmptyState } from "@/components/ui/misc";

export default async function MiniDoctors() {
  const { locale, t } = await getI18n();
  const doctors = await getDoctors(locale);
  return (
    <div className="px-4 pt-2 pb-4">
      <ScreenHeader title={t.doctors.title} className="mb-3" />
      {doctors.length ? (
        <div className="space-y-3">
          {doctors.map((d) => (
            <DoctorRow key={d.id} doctor={d} base="/tg" />
          ))}
        </div>
      ) : (
        <EmptyState title={t.doctors.empty} />
      )}
    </div>
  );
}
