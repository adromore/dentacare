import { getI18n } from "@/i18n/server";
import { getSettings, toClinicInfo } from "@/server/settings";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { BottomNav } from "@/components/layout/bottom-nav";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const { locale, t } = await getI18n();
  const clinic = toClinicInfo(await getSettings(), locale);
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader clinicName={clinic.name} />
      <main className="flex-1">{children}</main>
      <SiteFooter clinic={clinic} t={t} />
      <BottomNav base="" className="lg:hidden" />
    </div>
  );
}
