import Link from "next/link";
import { CalendarPlus, ChevronRight, Gift, LayoutGrid } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { getSettings, toClinicInfo } from "@/server/settings";
import { getDoctors, getServices } from "@/server/queries";
import { ButtonLink } from "@/components/ui/button";
import { Img, SectionTitle } from "@/components/ui/misc";
import { Logo } from "@/components/layout/logo";
import { ServiceCard } from "@/components/screens/service-card";
import { DoctorRow } from "@/components/screens/doctor-card";
import { ContactActions, ContactList } from "@/components/screens/contact-card";

export default async function MiniHome() {
  const { locale, t } = await getI18n();
  const [settings, services, doctors] = await Promise.all([getSettings(), getServices(locale), getDoctors(locale)]);
  const clinic = toClinicInfo(settings, locale);

  return (
    <div className="space-y-7 px-4 pt-4 pb-4">
      <header className="flex justify-center">
        <Logo name={clinic.name} href="/tg" />
      </header>

      {/* Hero */}
      <section className="card overflow-hidden bg-gradient-to-b from-white to-brand-50 px-5 pt-6 pb-5 text-center">
        <h1 className="text-[26px] leading-tight font-bold text-ink">{t.home.miniTitle}</h1>
        <p className="mx-auto mt-2 max-w-xs text-[15px] text-muted">{t.home.miniSubtitle}</p>
        <Img src="/illustrations/tooth-hero.svg" alt="" className="mx-auto mt-2 h-52 w-auto animate-pop" loading="eager" />
        <div className="mt-1 grid grid-cols-2 gap-2">
          {clinic.stats.map((s) => (
            <div key={s.label} className="rounded-2xl bg-white/80 px-3 py-2.5">
              <p className="text-lg font-bold text-brand-600">{s.value}</p>
              <p className="text-xs text-muted">{s.label}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 space-y-2.5">
          <ButtonLink href="/tg/consultation" size="lg" block>
            <Gift /> {t.home.ctaConsult}
          </ButtonLink>
          <ButtonLink href="/tg/services" size="lg" variant="white" block className="shadow-card">
            <LayoutGrid /> {t.home.ctaServices}
          </ButtonLink>
        </div>
      </section>

      {/* Quick booking */}
      <Link href="/tg/booking" className="card flex items-center gap-4 p-4 transition-shadow hover:shadow-float">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-500 text-white">
          <CalendarPlus className="size-6" />
        </span>
        <span className="flex-1">
          <span className="block font-semibold text-ink">{t.home.book}</span>
          <span className="block text-sm text-muted">{t.booking.chooseService} · {t.booking.chooseDoctor}</span>
        </span>
        <ChevronRight className="size-5 text-muted" />
      </Link>

      <section>
        <SectionTitle
          title={t.home.services}
          action={
            <Link href="/tg/services" className="text-sm font-semibold text-brand-600">
              {t.common.seeAll}
            </Link>
          }
        />
        <div className="grid grid-cols-2 gap-3">
          {services.slice(0, 4).map((s) => (
            <ServiceCard key={s.id} service={s} base="/tg" />
          ))}
        </div>
      </section>

      <section>
        <SectionTitle
          title={t.home.doctors}
          action={
            <Link href="/tg/doctors" className="text-sm font-semibold text-brand-600">
              {t.common.seeAll}
            </Link>
          }
        />
        <div className="space-y-3">
          {doctors.slice(0, 2).map((d) => (
            <DoctorRow key={d.id} doctor={d} base="/tg" />
          ))}
        </div>
      </section>

      <section className="card p-4">
        <h2 className="mb-4 text-lg font-bold text-ink">{t.contact.title}</h2>
        <ContactList clinic={clinic} />
        <ContactActions clinic={clinic} className="mt-5" />
      </section>
    </div>
  );
}
