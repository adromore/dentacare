import { getI18n } from "@/i18n/server";
import { ScreenHeader } from "@/components/layout/screen-header";
import { ConsultationForm } from "@/components/screens/consultation-form";

export default async function MiniConsultation() {
  const { t } = await getI18n();
  return (
    <div className="px-4 pt-2 pb-8">
      <ScreenHeader title={t.consultation.title} backHref="/tg" className="mb-3" />
      <ConsultationForm base="/tg" />
    </div>
  );
}
