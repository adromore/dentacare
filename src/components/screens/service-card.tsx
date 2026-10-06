"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronRight, Clock } from "lucide-react";
import { useI18n } from "@/i18n/client";
import type { ServiceDTO } from "@/server/queries";
import { Img } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

export function ServiceCard({ service, base, className }: { service: ServiceDTO; base: string; className?: string }) {
  const { t } = useI18n();
  return (
    <Link
      href={`${base}/services/${service.slug}`}
      className={cn("card group flex flex-col overflow-hidden transition-shadow hover:shadow-float", className)}
    >
      <div className="flex aspect-[4/3] items-center justify-center bg-gradient-to-b from-brand-50 to-white p-3">
        {service.imageUrl ? (
          <Img src={service.imageUrl} alt={service.name} className="h-full w-full object-contain transition-transform group-hover:scale-105" />
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-3 pt-2 sm:p-4 sm:pt-2">
        <p className="leading-snug font-semibold text-ink">{service.name}</p>
        <p className="mt-0.5 line-clamp-2 text-xs text-muted sm:text-sm">{service.shortDescription}</p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div>
            <p className="text-sm font-bold text-brand-600">{service.priceLabel}</p>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
              <Clock className="size-3" />
              {t.common.minutes(service.durationMin)}
            </p>
          </div>
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-500 transition-colors group-hover:bg-brand-500 group-hover:text-white">
            <ChevronRight className="size-4" />
          </span>
        </div>
      </div>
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
