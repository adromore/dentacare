import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { getServices } from "@/server/queries";
import { PageHero } from "@/components/layout/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { Img } from "@/components/ui/misc";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.prices.title, description: t.prices.note };
}

export default async function PricesPage() {
  const { locale, t } = await getI18n();
  const services = await getServices(locale);
  return (
    <>
      <PageHero title={t.prices.title} text={t.prices.note} />
      <div className="mx-auto max-w-4xl px-4">
        <div className="card overflow-hidden">
          <div className="hidden grid-cols-[1fr_140px_180px] gap-4 border-b border-line bg-brand-50/50 px-5 py-3 text-xs font-semibold tracking-wide text-muted uppercase sm:grid">
            <span>{t.prices.service}</span>
            <span>{t.prices.duration}</span>
            <span className="text-right">{t.prices.price}</span>
          </div>
          <ul className="divide-y divide-line">
            {services.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/services/${s.slug}`}
                  className="grid grid-cols-[auto_1fr_auto] items-center gap-3 px-4 py-3.5 transition-colors hover:bg-canvas sm:grid-cols-[auto_1fr_140px_180px] sm:gap-4 sm:px-5"
                >
                  <span className="flex size-11 items-center justify-center rounded-xl bg-brand-50 p-1">
                    {s.imageUrl ? <Img src={s.imageUrl} alt="" className="size-full object-contain" /> : null}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-ink">{s.name}</span>
                    <span className="block text-xs text-muted sm:hidden">{t.common.minutes(s.durationMin)}</span>
                  </span>
                  <span className="hidden text-sm text-muted sm:block">{t.common.minutes(s.durationMin)}</span>
                  <span className="flex items-center justify-end gap-1 text-right font-bold text-brand-600">
                    {s.priceLabel}
                    <ChevronRight className="hidden size-4 text-muted sm:block" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <ButtonLink href="/consultation" size="lg">
            {t.home.ctaConsult}
          </ButtonLink>
          <ButtonLink href="/booking" size="lg" variant="outline">
            {t.home.book}
          </ButtonLink>
        </div>
      </div>
    </>
  );
}
