import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/server/db";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { CATEGORY_LABELS } from "@/components/admin/labels";
import { buttonClass } from "@/components/ui/button";
import { EmptyState, Img } from "@/components/ui/misc";
import { dictionaries } from "@/i18n/dictionaries";
import { formatPrice } from "@/lib/format";
import { tr } from "@/lib/localized";
import { cn } from "@/lib/utils";

export const metadata = { title: "Xizmatlar" };

export default async function ServicesAdminPage() {
  const services = await prisma.service.findMany({
    orderBy: [{ isActive: "desc" }, { sortOrder: "asc" }],
    include: { _count: { select: { doctors: true } } },
  });

  return (
    <>
      <AdminPageHeader
        title="Xizmatlar va narxlar"
        subtitle="Saytda, Mini App va botda koʻrinadigan xizmatlar"
        actions={
          <Link href="/admin/services/new" className={buttonClass()}>
            <Plus /> Yangi xizmat
          </Link>
        }
      />
      {!services.length ? (
        <EmptyState title="Hozircha xizmatlar yoʻq" />
      ) : (
        <div className="card divide-y divide-line">
          {services.map((s) => (
            <Link key={s.id} href={`/admin/services/${s.id}`} className={cn("flex items-center gap-4 px-4 py-3 transition-colors hover:bg-canvas", !s.isActive && "opacity-60")}>
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-50 p-1">
                {s.imageUrl ? <Img src={s.imageUrl} alt="" className="size-full object-contain" /> : null}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-ink">{tr(s.name, "uz")}</p>
                <p className="truncate text-xs text-muted">
                  {CATEGORY_LABELS[s.category] ?? s.category} · {s.durationMin} daq · {s._count.doctors} shifokor
                </p>
              </div>
              <div className="text-right">
                <p className="font-bold whitespace-nowrap text-brand-600">{formatPrice(s.priceType, s.price, dictionaries.uz)}</p>
                <p className={cn("text-xs font-semibold", s.isActive ? "text-success-600" : "text-muted")}>{s.isActive ? "Faol" : "Arxiv"}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
