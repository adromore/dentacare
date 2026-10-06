import type { Metadata } from "next";
import { Award, CalendarClock, HeartHandshake, ShieldCheck } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { getSettings, toClinicInfo } from "@/server/settings";
import { PageHero } from "@/components/layout/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { Img } from "@/components/ui/misc";

const ICONS = [ShieldCheck, HeartHandshake, Award, CalendarClock];

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.about.title, description: t.about.lead };
}

export default async function AboutPage() {
  const { locale, t } = await getI18n();
  const clinic = toClinicInfo(await getSettings(), locale);
  return (
    <>
      <PageHero title={t.about.title} />
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 lg:grid-cols-2">
        <div>
          <p className="text-lg leading-relaxed font-medium text-ink">{t.about.lead}</p>
          {t.about.paragraphs.map((p) => (
            <p key={p} className="mt-4 leading-relaxed text-ink-soft">
              {p}
            </p>
          ))}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {clinic.stats.map((s) => (
              <div key={s.label} className="card px-3 py-4 text-center">
                <p className="text-xl font-extrabold text-brand-600">{s.value}</p>
                <p className="mt-0.5 text-xs text-muted">{s.label}</p>
              </div>
            ))}
          </div>
          <ButtonLink href="/consultation" size="lg" className="mt-6">
            {t.home.ctaConsult}
          </ButtonLink>
        </div>
        <div className="card flex aspect-square items-center justify-center bg-gradient-to-b from-brand-50 to-white p-10">
          <Img src="/illustrations/tooth-hero.svg" alt="" className="size-full" loading="eager" />
        </div>
      </div>
      <div className="mx-auto mt-12 grid max-w-6xl gap-4 px-4 sm:grid-cols-2 lg:grid-cols-4">
        {t.home.advantages.map((a, i) => {
          const Icon = ICONS[i % ICONS.length];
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
    </>
  );
}
