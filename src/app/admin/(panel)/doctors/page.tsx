import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/server/db";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { WEEKDAYS_SHORT } from "@/components/admin/labels";
import { buttonClass } from "@/components/ui/button";
import { Avatar, EmptyState, Rating } from "@/components/ui/misc";
import { tr } from "@/lib/localized";
import { minutesToHHMM } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata = { title: "Shifokorlar" };

export default async function DoctorsAdminPage() {
  const doctors = await prisma.doctor.findMany({
    orderBy: [{ isActive: "desc" }, { sortOrder: "asc" }],
    include: { services: { include: { service: true } }, schedules: { orderBy: { weekday: "asc" } } },
  });

  return (
    <>
      <AdminPageHeader
        title="Shifokorlar"
        subtitle="Profil, xizmatlar va ish jadvali"
        actions={
          <Link href="/admin/doctors/new" className={buttonClass()}>
            <Plus /> Yangi shifokor
          </Link>
        }
      />
      {!doctors.length ? (
        <EmptyState title="Hozircha shifokorlar yoʻq" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {doctors.map((d) => (
            <Link key={d.id} href={`/admin/doctors/${d.id}`} className={cn("card block p-5 transition-shadow hover:shadow-float", !d.isActive && "opacity-60")}>
              <div className="flex items-center gap-4">
                <Avatar src={d.photoUrl} name={d.name} className="size-16" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">{d.name}</p>
                  <p className="text-sm text-brand-600">{tr(d.specialty, "uz")}</p>
                  <div className="mt-1 flex items-center gap-3 text-xs text-muted">
                    <Rating value={d.rating} className="text-xs" />
                    <span>{d.experienceYears} yil</span>
                    {!d.isActive ? <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold">Arxiv</span> : null}
                  </div>
                </div>
              </div>
              <div className="mt-4 flex gap-1">
                {WEEKDAYS_SHORT.map((w, i) => {
                  const s = d.schedules.find((x) => x.weekday === i + 1);
                  return (
                    <div key={w} className={cn("flex-1 rounded-lg py-1.5 text-center text-[11px]", s ? "bg-brand-50 text-brand-700" : "bg-canvas text-muted/60")}>
                      <p className="font-semibold">{w}</p>
                      <p>{s ? minutesToHHMM(s.startMin).slice(0, 2) + "–" + minutesToHHMM(s.endMin).slice(0, 2) : "—"}</p>
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {d.services.map((x) => (
                  <span key={x.serviceId} className="rounded-full bg-canvas px-2.5 py-1 text-xs text-ink-soft">
                    {tr(x.service.name, "uz")}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
