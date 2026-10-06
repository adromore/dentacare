"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, Clock } from "lucide-react";
import { useI18n } from "@/i18n/client";
import type { ServiceDTO } from "@/server/queries";
import { Picture } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

/** Grid card: photo on top, name, short description, price and duration. */
export function ServiceCard({ service, base, className }: { service: ServiceDTO; base: string; className?: string }) {
  const { t } = useI18n();
  return (
    <Link
      href={`${base}/services/${service.slug}`}
      className={cn("card group flex flex-col overflow-hidden transition-shadow hover:shadow-float", className)}
    >
      <div className="relative">
        <Picture src={service.imageUrl} alt={service.name} className="aspect-[4/3] transition-transform duration-300 group-hover:scale-[1.03]" />
        <span className="absolute top-2 left-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-ink shadow-sm backdrop-blur">
          {service.priceLabel}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <p className="leading-snug font-semibold text-ink">{service.name}</p>
        <p className="mt-0.5 line-clamp-2 text-xs text-muted sm:text-sm">{service.shortDescription}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <span className="flex items-center gap-1 text-xs text-muted">
            <Clock className="size-3.5" />
            {t.common.minutes(service.durationMin)}
          </span>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600 transition-colors group-hover:bg-brand-500 group-hover:text-white">
            <ArrowUpRight className="size-4" />
          </span>
        </div>
      </div>
    </Link>
  );
}

/** Compact card for horizontal carousels (Mini App home). */
export function ServiceTile({ service, base }: { service: ServiceDTO; base: string }) {
  return (
    <Link href={`${base}/services/${service.slug}`} className="group w-40 shrink-0 snap-start">
      <Picture src={service.imageUrl} alt={service.name} className="aspect-[4/5] rounded-2xl shadow-card" />
      <p className="mt-2 line-clamp-1 text-sm font-semibold text-ink">{service.name}</p>
      <p className="text-xs font-medium text-brand-600">{service.priceLabel}</p>
    </Link>
  );
}

/** Services grid with category chips. */
export function ServicesBrowser({ services, base, className }: { services: ServiceDTO[]; base: string; className?: string }) {
  const { t } = useI18n();
  const [category, setCategory] = useState("all");
  const categories = useMemo(() => ["all", ...new Set(services.map((s) => s.category))], [services]);
  const list = category === "all" ? services : services.filter((s) => s.category === category);

  return (
    <div className={className}>
      <div className="scrollbar-none -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={cn(
              "h-9 shrink-0 rounded-full px-4 text-sm font-medium transition-colors",
              category === c ? "bg-brand-500 text-white" : "bg-white text-ink-soft shadow-card hover:text-brand-600",
            )}
          >
            {t.services.categories[c] ?? c}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
        {list.map((s) => (
          <ServiceCard key={s.id} service={s} base={base} />
        ))}
      </div>
    </div>
  );
}
