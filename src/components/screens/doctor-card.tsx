"use client";

import { BriefcaseMedical, Star } from "lucide-react";
import { useI18n } from "@/i18n/client";
import type { DoctorDTO } from "@/server/queries";
import { Avatar, Rating } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Horizontal doctor card (mobile lists). `bookHref` overrides the default "choose doctor" link. */
export function DoctorRow({ doctor, base, bookHref, className }: { doctor: DoctorDTO; base: string; bookHref?: string; className?: string }) {
  const { t } = useI18n();
  return (
    <div className={cn("card flex gap-4 p-4", className)}>
      <Avatar src={doctor.photoUrl} name={doctor.name} className="size-20 rounded-2xl" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-ink">{doctor.name}</p>
        <p className="text-sm font-medium text-brand-600">{doctor.specialty}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
          <Rating value={doctor.rating} reviews={t.common.reviews(doctor.reviewsCount)} className="text-xs" />
          <span className="flex items-center gap-1 text-xs text-muted">
            <BriefcaseMedical className="size-3.5" />
            {t.common.yearsExp(doctor.experienceYears)}
          </span>
        </div>
        {doctor.bio ? <p className="mt-2 line-clamp-2 text-xs text-muted">{doctor.bio}</p> : null}
        <ButtonLink href={bookHref ?? `${base}/booking?doctor=${doctor.id}`} variant="secondary" size="sm" className="mt-3">
          {t.doctors.choose}
        </ButtonLink>
      </div>
    </div>
  );
}

/** Compact doctor card for horizontal carousels (Mini App home). */
export function DoctorSlide({ doctor, base }: { doctor: DoctorDTO; base: string }) {
  const { t } = useI18n();
  return (
    <div className="card w-44 shrink-0 snap-start overflow-hidden">
      <div className="relative aspect-[4/5] bg-brand-50">
        <Avatar src={doctor.photoUrl} name={doctor.name} className="size-full rounded-none text-3xl" />
        <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-ink shadow-sm backdrop-blur">
          <Star className="size-3 fill-amber-400 text-amber-400" /> {doctor.rating.toFixed(1)}
        </span>
      </div>
      <div className="p-3">
        <p className="line-clamp-1 text-sm font-semibold text-ink">{doctor.name}</p>
        <p className="line-clamp-1 text-xs font-medium text-brand-600">{doctor.specialty}</p>
        <p className="mt-0.5 text-[11px] text-muted">{t.common.yearsExp(doctor.experienceYears)}</p>
        <ButtonLink href={`${base}/booking?doctor=${doctor.id}`} variant="secondary" size="xs" block className="mt-2.5">
          {t.doctors.choose}
        </ButtonLink>
      </div>
    </div>
  );
}

/** Vertical doctor tile (web grids). */
export function DoctorTile({ doctor, base, className }: { doctor: DoctorDTO; base: string; className?: string }) {
  const { t } = useI18n();
  return (
    <div className={cn("card flex flex-col overflow-hidden", className)}>
      <div className="aspect-[4/3] bg-brand-50">
        <Avatar src={doctor.photoUrl} name={doctor.name} className="size-full rounded-none text-3xl" />
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="font-semibold text-ink">{doctor.name}</p>
        <p className="text-sm font-medium text-brand-600">{doctor.specialty}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <Rating value={doctor.rating} reviews={t.common.reviews(doctor.reviewsCount)} className="text-xs" />
          <span className="text-xs text-muted">{t.common.yearsExp(doctor.experienceYears)}</span>
        </div>
        <ButtonLink href={`${base}/booking?doctor=${doctor.id}`} variant="primary" size="sm" block className="mt-4">
          {t.doctors.book}
        </ButtonLink>
      </div>
    </div>
  );
}
