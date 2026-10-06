import { prisma } from "@/server/db";
import { getAdminCatalog, toAdminAppointment } from "@/server/admin-queries";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { AppointmentsBoard, NewAppointmentButton } from "@/components/admin/appointments-board";
import { FilterChips, FilterSelect, Pager, SearchBox } from "@/components/admin/filters";
import { STATUS_LABELS } from "@/components/admin/labels";
import { addDays, fromLocal, todayKey } from "@/lib/time";
import type { AppointmentStatus, Prisma } from "@/generated/prisma/client";

export const metadata = { title: "Qabullar" };

const PAGE_SIZE = 40;
const RANGES = [
  { value: "upcoming", label: "Kelgusi" },
  { value: "today", label: "Bugun" },
  { value: "tomorrow", label: "Ertaga" },
  { value: "week", label: "7 kun" },
  { value: "past", label: "Oʻtgan" },
  { value: "all", label: "Hammasi" },
];

function rangeWhere(range: string): Prisma.AppointmentWhereInput {
  const today = todayKey();
  const at = (key: string) => fromLocal(key, 0);
  switch (range) {
    case "today":
      return { startsAt: { gte: at(today), lt: at(addDays(today, 1)) } };
    case "tomorrow":
      return { startsAt: { gte: at(addDays(today, 1)), lt: at(addDays(today, 2)) } };
    case "week":
      return { startsAt: { gte: at(today), lt: at(addDays(today, 7)) } };
    case "past":
      return { startsAt: { lt: new Date() } };
    case "all":
      return {};
    default:
      return { startsAt: { gte: at(today) } };
  }
}

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function AppointmentsPage({ searchParams }: PageProps<"/admin/appointments">) {
  const sp = await searchParams;
  const status = one(sp.status);
  const range = one(sp.range) || "upcoming";
  const doctor = one(sp.doctor);
  const q = one(sp.q).trim();
  const page = Math.max(1, Number(one(sp.page)) || 1);

  const digits = q.replace(/\D/g, "");
  const base: Prisma.AppointmentWhereInput = {
    ...rangeWhere(range),
    ...(doctor ? { doctorId: doctor } : {}),
    ...(q
      ? {
          OR: [
            { patientName: { contains: q, mode: "insensitive" } },
            { code: { contains: q.toUpperCase() } },
            ...(digits.length >= 3 ? [{ patientPhone: { contains: digits } }] : []),
          ],
        }
      : {}),
  };
  const where = { ...base, ...(status ? { status: status as AppointmentStatus } : {}) };

  const [catalog, total, rows, groups] = await Promise.all([
    getAdminCatalog(),
    prisma.appointment.count({ where }),
    prisma.appointment.findMany({
      where,
      include: { service: true, doctor: true },
      orderBy: { startsAt: range === "past" ? "desc" : "asc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.appointment.groupBy({ by: ["status"], where: base, _count: true }),
  ]);
  const counts = Object.fromEntries(groups.map((g) => [g.status, g._count]));
  const all = groups.reduce((s, g) => s + g._count, 0);

  return (
    <>
      <AdminPageHeader title="Qabullar" subtitle="Yaratish, tasdiqlash, koʻchirish va yakunlash" actions={<NewAppointmentButton catalog={catalog} className="hidden sm:inline-flex" />} />
      <div className="mb-4 space-y-3">
        <FilterChips
          name="status"
          value={status}
          options={[{ value: "", label: "Barchasi", count: all }, ...Object.keys(STATUS_LABELS).map((s) => ({ value: s, label: STATUS_LABELS[s], count: counts[s] ?? 0 }))]}
        />
        <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <SearchBox placeholder="Ism, telefon yoki kod (DC-…)" />
          <FilterSelect name="range" value={range} options={RANGES} />
          <FilterSelect
            name="doctor"
            value={doctor}
            options={[{ value: "", label: "Barcha shifokorlar" }, ...catalog.doctors.map((d) => ({ value: d.id, label: d.name }))]}
          />
        </div>
      </div>
      <AppointmentsBoard rows={rows.map(toAdminAppointment)} catalog={catalog} />
      <Pager page={page} total={total} pageSize={PAGE_SIZE} />
    </>
  );
}
