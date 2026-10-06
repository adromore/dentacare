import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { prisma } from "@/server/db";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { DoctorForm } from "@/components/admin/doctor-form";
import type { DoctorInput } from "@/app/admin/actions/doctors";
import { asLocalizedText, tr } from "@/lib/localized";
import { dbDateToKey, minutesToHHMM, todayKey } from "@/lib/time";

const DEFAULT_DAY = { start: "09:00", end: "18:00", breakStart: "13:00", breakEnd: "14:00" };

export default async function DoctorEditPage({ params }: PageProps<"/admin/doctors/[id]">) {
  const { id } = await params;
  const isNew = id === "new";
  const [doctor, services] = await Promise.all([
    isNew
      ? null
      : prisma.doctor.findUnique({
          where: { id },
          include: {
            services: true,
            schedules: true,
            timeOff: { where: { endDate: { gte: new Date(`${todayKey()}T00:00:00Z`) } }, orderBy: { startDate: "asc" } },
          },
        }),
    prisma.service.findMany({ orderBy: [{ isActive: "desc" }, { sortOrder: "asc" }] }),
  ]);
  if (!isNew && !doctor) notFound();

  const initial: DoctorInput = {
    name: doctor?.name ?? "",
    photoUrl: doctor?.photoUrl ?? "",
    specialty: asLocalizedText(doctor?.specialty),
    bio: asLocalizedText(doctor?.bio),
    experienceYears: doctor?.experienceYears ?? 0,
    rating: doctor?.rating ?? 5,
    reviewsCount: doctor?.reviewsCount ?? 0,
    isActive: doctor?.isActive ?? true,
    sortOrder: doctor?.sortOrder ?? 0,
    serviceIds: doctor?.services.map((s) => s.serviceId) ?? [],
    schedule: Array.from({ length: 7 }, (_, i) => {
      const s = doctor?.schedules.find((x) => x.weekday === i + 1);
      if (!s) return { weekday: i + 1, working: isNew && i < 6, ...DEFAULT_DAY };
      return {
        weekday: i + 1,
        working: true,
        start: minutesToHHMM(s.startMin),
        end: minutesToHHMM(s.endMin),
        breakStart: s.breakStartMin != null ? minutesToHHMM(s.breakStartMin) : "",
        breakEnd: s.breakEndMin != null ? minutesToHHMM(s.breakEndMin) : "",
      };
    }),
  };

  return (
    <>
      <Link href="/admin/doctors" className="mb-2 inline-flex items-center gap-1 text-sm text-muted hover:text-brand-600">
        <ChevronLeft className="size-4" /> Shifokorlar
      </Link>
      <AdminPageHeader title={isNew ? "Yangi shifokor" : doctor!.name} />
      <DoctorForm
        id={isNew ? null : id}
        initial={initial}
        services={services.map((s) => ({ id: s.id, name: tr(s.name, "uz"), isActive: s.isActive }))}
        timeOff={(doctor?.timeOff ?? []).map((t) => ({ id: t.id, startDate: dbDateToKey(t.startDate), endDate: dbDateToKey(t.endDate), reason: t.reason }))}
      />
    </>
  );
}
