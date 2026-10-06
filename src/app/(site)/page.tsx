import Link from "next/link";
import { ArrowRight, Award, CalendarClock, CheckCircle2, Gift, HeartHandshake, LayoutGrid, ShieldCheck, Star } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { getSettings, toClinicInfo } from "@/server/settings";
import { getDoctors, getServices } from "@/server/queries";
import { ButtonLink } from "@/components/ui/button";
import { Img } from "@/components/ui/misc";
import { ServiceCard } from "@/components/screens/service-card";
import { DoctorTile } from "@/components/screens/doctor-card";
import { ConsultationForm } from "@/components/screens/consultation-form";
import { ContactActions, ContactList, MapEmbed } from "@/components/screens/contact-card";

const HERO_PHOTO = "https://images.unsplash.com/photo-1758600587683-d86675a2f6e9?w=900&h=1000&fit=crop&crop=faces&q=80&auto=format";
const ADVANTAGE_ICONS = [ShieldCheck, HeartHandshake, Award, CalendarClock];

export default async function HomePage() {
  const { locale, t } = await getI18n();
  const [settings, services, doctors] = await Promise.all([getSettings(), getServices(locale), getDoctors(locale)]);
  const clinic = toClinicInfo(settings, locale);
  const [firstWord, ...rest] = t.home.webTitle.split(" — ");
  const reviews = doctors.reduce((sum, d) => sum + d.reviewsCount, 0);
  const rating = doctors.length ? doctors.reduce((sum, d) => sum + d.rating, 0) / doctors.length : 5;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Dentist",
    name: clinic.name,
    telephone: clinic.phone,
    address: clinic.address,
    openingHours: "Mo-Sa 09:00-18:00",
    url: process.env.NEXT_PUBLIC_APP_URL,
    priceRange: "$$",
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-40 -right-40 size-[520px] rounded-full bg-brand-100/60 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pt-8 pb-12 sm:pt-12 lg:grid-cols-[1.05fr_1fr] lg:pt-16 lg:pb-20">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-brand-600 shadow-card">
              <Img src="/illustrations/tooth-mark.svg" alt="" className="size-4" loading="eager" />
              {t.home.webBadge}
            </span>
            <h1 className="mt-5 text-4xl leading-[1.1] font-extrabold tracking-tight text-ink sm:text-5xl lg:text-[56px]">
              {firstWord}
              {rest.length ? (
                <>
                  {" — "}
                  <span className="text-brand-500">{rest.join(" — ")}</span>
                </>
              ) : null}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">{t.home.webSubtitle}</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/consultation" size="lg">
                <Gift /> {t.home.ctaConsult}
              </ButtonLink>
              <ButtonLink href="/services" size="lg" variant="outline">
                <LayoutGrid /> {t.home.ctaServices}
              </ButtonLink>
            </div>
            <div className="mt-8 grid max-w-xl grid-cols-2 gap-3 sm:grid-cols-4">
              {clinic.stats.map((s) => (
                <div key={s.label}>
                  <p className="text-2xl font-extrabold text-ink">{s.value}</p>
                  <p className="text-xs text-muted">{s.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="absolute inset-6 rounded-[2.5rem] bg-gradient-to-br from-brand-200 to-brand-500 opacity-30 blur-2xl" />
            <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-brand-100 shadow-float sm:aspect-[9/10]">
              <Img src={HERO_PHOTO} alt={clinic.name} className="size-full object-cover" loading="eager" />
            </div>
            <div className="absolute -bottom-5 -left-3 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-float sm:-left-6">
              <span className="flex size-10 items-center justify-center rounded-xl bg-amber-50">
                <Star className="size-5 fill-amber-400 text-amber-400" />
              </span>
              <div>
                <p className="text-lg leading-none font-bold text-ink">{rating.toFixed(1)}</p>
                <p className="text-xs text-muted">{t.common.reviews(reviews)}</p>
              </div>
            </div>
            <div className="absolute -top-4 -right-2 hidden size-28 rounded-3xl bg-white p-2 shadow-float sm:block">
              <Img src="/illustrations/tooth-hero.svg" alt="" className="size-full" loading="eager" />
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-ink sm:text-3xl">{t.home.services}</h2>
            <p className="mt-1 text-muted">{t.home.servicesText}</p>
          </div>
          <Link href="/services" className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:gap-2">
            {t.common.seeAll} <ArrowRight className="size-4 transition-all" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {services.map((s) => (
            <ServiceCard key={s.id} service={s} base="" />
          ))}
        </div>
      </section>

      {/* Doctors */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-ink sm:text-3xl">{t.home.doctors}</h2>
            <p className="mt-1 text-muted">{t.home.doctorsText}</p>
          </div>
          <Link href="/doctors" className="inline-flex items-center gap-1 font-semibold text-brand-600">
            {t.common.seeAll} <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4">
          {doctors.map((d) => (
            <DoctorTile key={d.id} doctor={d} base="" />
          ))}
        </div>
      </section>

      {/* Advantages */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
        <h2 className="mb-6 text-2xl font-bold text-ink sm:text-3xl">{t.home.whyUs}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {t.home.advantages.map((a, i) => {
            const Icon = ADVANTAGE_ICONS[i % ADVANTAGE_ICONS.length];
            return (
              <div key={a.title} className="card p-5">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
                  <Icon className="size-6" />
                </span>
                <p className="mt-4 font-semibold text-ink">{a.title}</p>
                <p className="mt-1 text-sm text-muted">{a.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Free consultation */}
      <section id="consultation" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-10 sm:py-14">
        <div className="grid overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-500 to-brand-700 lg:grid-cols-2">
          <div className="relative p-7 text-white sm:p-10">
            <h2 className="text-2xl font-bold sm:text-3xl">{t.home.consultSectionTitle}</h2>
            <p className="mt-3 max-w-md text-white/85">{t.home.consultSectionText}</p>
            <ul className="mt-6 space-y-3">
              {t.home.consultPoints.map((p) => (
                <li key={p} className="flex items-center gap-3 font-medium">
                  <CheckCircle2 className="size-5 text-brand-200" /> {p}
                </li>
              ))}
            </ul>
            <Img src="/illustrations/consultation.svg" alt="" className="mt-8 hidden size-48 opacity-95 lg:block" />
          </div>
          <div className="bg-white p-5 sm:p-8 lg:m-3 lg:rounded-[1.6rem]">
            <ConsultationForm base="" variant="embedded" />
          </div>
        </div>
      </section>

      {/* Contact */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
        <h2 className="mb-6 text-2xl font-bold text-ink sm:text-3xl">{t.home.contactTitle}</h2>
        <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
          <div className="card p-6">
            <ContactList clinic={clinic} />
            <ContactActions clinic={clinic} className="mt-6" />
          </div>
          <MapEmbed clinic={clinic} className="min-h-80" />
        </div>
      </section>
    </>
  );
}
