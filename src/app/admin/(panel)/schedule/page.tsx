import { prisma } from "@/server/db";
import { getAdminCatalog, toAdminAppointment } from "@/server/admin-queries";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { DayCalendar, type CalendarDoctor } from "@/components/admin/day-calendar";
import { addDays, dateKeyToDbDate, fromLocal, isValidDateKey, todayKey, weekdayOf } from "@/lib/time";

export const metadata = { title: "Jadval" };

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function SchedulePage({ searchParams }: PageProps<"/admin/schedule">) {
  const sp = await searchParams;
  const dateKey = isValidDateKey(one(sp.date)) ? one(sp.date) : todayKey();
  const doctorFilter = one(sp.doctor);
  const day = dateKeyToDbDate(dateKey);

  const [catalog, doctors, appointments] = await Promise.all([
    getAdminCatalog(),
    prisma.doctor.findMany({
      where: doctorFilter ? { id: doctorFilter } : { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: {
        schedules: { where: { weekday: weekdayOf(dateKey) } },
        timeOff: { where: { startDate: { lte: day }, endDate: { gte: day } } },
      },
    }),
    prisma.appointment.findMany({
      where: {
        startsAt: { gte: fromLocal(dateKey, 0), lt: fromLocal(addDays(dateKey, 1), 0) },
        status: { not: "CANCELLED" },
        ...(doctorFilter ? { doctorId: doctorFilter } : {}),
      },
      include: { service: true, doctor: true },
      orderBy: { startsAt: "asc" },
    }),
  ]);

  const calendarDoctors: CalendarDoctor[] = doctors.map((d) => {
    const s = d.schedules[0];
    const off = d.timeOff[0];
    return {
      id: d.id,
      name: d.name,
      photoUrl: d.photoUrl,
      work: s && !off ? { start: s.startMin, end: s.endMin, breakStart: s.breakStartMin, breakEnd: s.breakEndMin } : null,
      offReason: off ? off.reason || "Dam olish" : null,
    };
  });

  return (
    <>
      <AdminPageHeader title="Jadval" subtitle={`${appointments.length} ta qabul · boʻsh joyni bosib yangi qabul qoʻshing`} />
      <DayCalendar
        dateKey={dateKey}
        doctors={calendarDoctors}
        appointments={appointments.map(toAdminAppointment)}
        catalog={catalog}
        allDoctors={catalog.doctors.filter((d) => d.isActive)}
        doctorFilter={doctorFilter}
      />
    </>
  );
}
