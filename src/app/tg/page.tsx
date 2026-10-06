import Link from "next/link";
import { Award, CalendarPlus, ChevronRight, Gift, HeartHandshake, Phone, ShieldCheck, Sparkles, Star } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { getSettings, toClinicInfo } from "@/server/settings";
import { getDoctors, getServices } from "@/server/queries";
import { ButtonLink } from "@/components/ui/button";
import { Img } from "@/components/ui/misc";
import { ServiceTile } from "@/components/screens/service-card";
import { DoctorSlide } from "@/components/screens/doctor-card";
import { ContactActions, ContactList } from "@/components/screens/contact-card";
import { MiniGreeting } from "@/components/screens/mini-greeting";
import { PHOTOS } from "@/lib/photos";

const ADVANTAGE_ICONS = [ShieldCheck, HeartHandshake, Award, Sparkles];

function SectionHead({ title, href, more }: { title: string; href?: string; more?: string }) {
  return (
    <div className="mb-3 flex items-end justify-between px-4">
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      {href ? (
        <Link href={href} className="flex items-center gap-0.5 text-sm font-semibold text-brand-600">
          {more} <ChevronRight className="size-4" />
        </Link>
      ) : null}
    </div>
  );
}

export default async function MiniHome() {
  const { locale, t } = await getI18n();
  const [settings, services, doctors] = await Promise.all([getSettings(), getServices(locale), getDoctors(locale)]);
  const clinic = toClinicInfo(settings, locale);
  const reviews = doctors.reduce((sum, d) => sum + d.reviewsCount, 0);
  const rating = doctors.length ? doctors.reduce((sum, d) => sum + d.rating, 0) / doctors.length : 5;

  return (
    <div className="pb-6">
      {/* Hero: real photo with the app bar on top of it */}
      <section className="relative overflow-hidden rounded-b-[2rem] bg-brand-800">
        <Img
          src={PHOTOS.heroSmile}
          alt=""
          loading="eager"
          className="absolute inset-0 size-full object-cover object-[50%_8%]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-900/95 via-brand-900/45 to-brand-900/25" />
        <div className="relative px-4 pt-4 pb-10 text-white">
          <header className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex size-10 items-center justify-center rounded-2xl bg-white shadow-lg">
                <Img src="/illustrations/tooth-mark.svg" alt="" className="size-7" loading="eager" />
              </span>
              <div className="leading-tight">
                <p className="text-[17px] font-bold">{clinic.name}</p>
                <p className="text-xs text-white/75">{t.home.webBadge}</p>
              </div>
            </div>
            <a
              href={`tel:${clinic.phone}`}
              aria-label={t.home.callUs}
              className="flex size-10 items-center justify-center rounded-2xl bg-white/15 backdrop-blur transition-colors hover:bg-white/25"
            >
              <Phone className="size-5" />
            </a>
          </header>

          <div className="mt-28">
            <MiniGreeting className="text-sm font-medium text-white/85" />
            <h1 className="mt-1 text-[28px] leading-[1.15] font-extrabold tracking-tight">{t.home.miniTitle}</h1>
            <p className="mt-2 max-w-xs text-sm text-white/80">{t.home.miniSubtitle}</p>
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
              <Star className="size-3.5 fill-amber-400 text-amber-400" />
              {rating.toFixed(1)} · {t.common.reviews(reviews)}
            </span>
          </div>
        </div>
      </section>

      {/* Main actions, overlapping the hero */}
      <div className="relative z-10 -mt-6 px-4">
        <div className="card space-y-2.5 p-3">
          <ButtonLink href="/tg/consultation" size="lg" block>
            <Gift /> {t.home.ctaConsult}
          </ButtonLink>
          <ButtonLink href="/tg/booking" size="lg" variant="secondary" block>
            <CalendarPlus /> {t.home.book}
          </ButtonLink>
        </div>
      </div>

      {/* Trust indicators */}
      <div className="mx-4 mt-4 grid grid-cols-4 divide-x divide-line rounded-2xl bg-white py-3 shadow-card">
        {clinic.stats.map((s) => (
          <div key={s.label} className="px-1 text-center">
            <p className="text-[15px] font-extrabold text-brand-600">{s.value}</p>
            <p className="mt-0.5 text-[10px] leading-tight text-muted">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Services carousel */}
      <section className="mt-7">
        <SectionHead title={t.home.services} href="/tg/services" more={t.common.seeAll} />
        <div className="scrollbar-none flex snap-x gap-3 overflow-x-auto px-4 pb-1">
          {services.map((s) => (
            <ServiceTile key={s.id} service={s} base="/tg" />
          ))}
        </div>
      </section>

      {/* Doctors carousel */}
      <section className="mt-7">
        <SectionHead title={t.home.doctors} href="/tg/doctors" more={t.common.seeAll} />
        <div className="scrollbar-none flex snap-x gap-3 overflow-x-auto px-4 pb-2">
          {doctors.map((d) => (
            <DoctorSlide key={d.id} doctor={d} base="/tg" />
          ))}
        </div>
      </section>

      {/* Why us */}
      <section className="mt-6 px-4">
        <h2 className="mb-3 text-lg font-bold text-ink">{t.home.whyUs}</h2>
        <div className="grid grid-cols-2 gap-3">
          {t.home.advantages.map((a, i) => {
            const Icon = ADVANTAGE_ICONS[i % ADVANTAGE_ICONS.length];
            return (
              <div key={a.title} className="card p-3.5">
                <span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
                  <Icon className="size-5" />
                </span>
                <p className="mt-2.5 text-sm leading-snug font-semibold text-ink">{a.title}</p>
                <p className="mt-0.5 line-clamp-3 text-xs text-muted">{a.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Contact */}
      <section className="mx-4 mt-6 overflow-hidden rounded-[var(--radius-card)] bg-white shadow-card">
        <Img src={PHOTOS.clinicRoom} alt="" className="h-32 w-full object-cover" />
        <div className="p-4">
          <h2 className="mb-4 text-lg font-bold text-ink">{t.contact.title}</h2>
          <ContactList clinic={clinic} />
          <ContactActions clinic={clinic} className="mt-5" />
        </div>
      </section>
    </div>
  );
}
