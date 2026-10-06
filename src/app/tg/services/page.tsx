import { getI18n } from "@/i18n/server";
import { getServices } from "@/server/queries";
import { ScreenHeader } from "@/components/layout/screen-header";
import { ServicesBrowser } from "@/components/screens/service-card";
import { EmptyState } from "@/components/ui/misc";

export default async function MiniServices() {
  const { locale, t } = await getI18n();
  const services = await getServices(locale);
  return (
    <div className="px-4 pt-2 pb-4">
      <ScreenHeader title={t.services.title} className="mb-3" />
      {services.length ? <ServicesBrowser services={services} base="/tg" /> : <EmptyState title={t.services.empty} />}
    </div>
  );
}
