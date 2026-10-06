"use client";

import { CheckCircle2, Clock, Wallet } from "lucide-react";
import { useI18n } from "@/i18n/client";
import type { DoctorDTO, ServiceDetailDTO } from "@/server/queries";
import { ScreenHeader } from "@/components/layout/screen-header";
import { ButtonLink } from "@/components/ui/button";
import { Img } from "@/components/ui/misc";
import { DoctorRow } from "./doctor-card";

export function ServiceDetail({
  service,
  doctors,
  base,
  layout = "mobile",
}: {
  service: ServiceDetailDTO;
  doctors: DoctorDTO[];
  base: string;
  layout?: "mobile" | "web";
}) {
  const { t } = useI18n();
  const isFree = service.priceType === "FREE";
  const bookHref = `${base}/booking?service=${service.slug}`;
  const primary = isFree
    ? { href: `${base}/consultation`, label: t.services.freeConsult }
    : { href: bookHref, label: t.services.book };

  const info = (
    <>
      <h1 className="text-2xl font-bold text-ink sm:text-3xl">{service.name}</h1>
      <p className="mt-1 text-[15px] font-medium text-brand-600">{service.shortDescription}</p>
      {service.description ? <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{service.description}</p> : null}

      {service.benefits.length ? (
        <ul className="mt-5 space-y-2.5">
          {service.benefits.map((b) => (
            <li key={b} className="flex items-start gap-3 text-[15px] text-ink">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-brand-500" />
              {b}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="card flex items-center gap-3 p-3.5">
          <span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
            <Clock className="size-5" />
          </span>
          <div>
            <p className="text-xs text-muted">{t.services.duration}</p>
            <p className="font-semibold text-ink">{t.common.minutes(service.durationMin)}</p>
          </div>
        </div>
        <div className="card flex items-center gap-3 p-3.5">
          <span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
            <Wallet className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs text-muted">{t.services.price}</p>
            <p className="font-semibold text-ink">{service.priceLabel}</p>
          </div>
        </div>
      </div>
    </>
  );

  const doctorList = doctors.length ? (
    <section className="mt-8">
      <h2 className="mb-3 text-lg font-bold text-ink">{t.services.doctorsForService}</h2>
      <div className="grid gap-3 md:grid-cols-2">
        {doctors.map((d) => (
          <DoctorRow key={d.id} doctor={d} base={base} bookHref={`${bookHref}&doctor=${d.id}`} />
        ))}
      </div>
    </section>
  ) : null;

  if (layout === "web") {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
        <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
          <div className="card flex aspect-square items-center justify-center bg-gradient-to-b from-brand-50 to-white p-10 lg:sticky lg:top-24">
            {service.imageUrl ? <Img src={service.imageUrl} alt={service.name} className="h-full w-full object-contain" /> : null}
          </div>
          <div>
            {info}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href={primary.href} size="lg">
                {primary.label}
              </ButtonLink>
              {isFree ? (
                <ButtonLink href={bookHref} size="lg" variant="outline">
                  {t.services.bookWithDoctor}
                </ButtonLink>
              ) : null}
            </div>
          </div>
        </div>
        {doctorList}
      </div>
    );
  }

  return (
    <div className="px-4 pt-2 pb-32">
      <ScreenHeader title={t.services.detailTitle} backHref={`${base}/services`} />
      <div className="card mt-2 flex aspect-[16/10] items-center justify-center bg-gradient-to-b from-brand-50 to-white p-6">
        {service.imageUrl ? <Img src={service.imageUrl} alt={service.name} className="h-full w-full object-contain" loading="eager" /> : null}
      </div>
      <div className="mt-5">{info}</div>
      {doctorList}
      <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 pt-3 backdrop-blur">
        <div className="mx-auto max-w-md space-y-2 pb-3">
          <ButtonLink href={primary.href} size="lg" block>
            {primary.label}
          </ButtonLink>
          {isFree ? (
            <ButtonLink href={bookHref} size="md" variant="ghost" block>
              {t.services.bookWithDoctor}
            </ButtonLink>
          ) : null}
        </div>
      </div>
    </div>
  );
}
