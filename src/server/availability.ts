import { prisma, type Db } from "./db";
import { getSettings, type Settings } from "./settings";
import { computeDaySlots, type BusyInterval } from "@/lib/slots";
import { addDays, dateKeyToDbDate, daysOfMonth, dbDateToKey, fromLocal, minutesToHHMM, todayKey, weekdayOf } from "@/lib/time";

export const ACTIVE_STATUSES = ["NEW", "CONFIRMED"] as const;

export type SlotRules = {
  /** Admin: allow booking closer than minLeadMinutes / in the past. */
  ignoreLead?: boolean;
  /** Admin: allow dates beyond bookingHorizonDays. */
  ignoreHorizon?: boolean;
  /** Rescheduling: the appointment itself must not block its own slot. */
  excludeAppointmentId?: string;
};

type PlanDoctor = {
  id: string;
  schedules: { weekday: number; startMin: number; endMin: number; breakStartMin: number | null; breakEndMin: number | null }[];
  timeOff: { startDate: Date; endDate: Date }[];
};

export type DaySlot = { minutes: number; time: string; doctorIds: string[] };

function bookingWindow(settings: Settings, rules: SlotRules, now = new Date()) {
  const today = todayKey(now);
  return {
    firstDay: rules.ignoreHorizon ? "2000-01-01" : today,
    lastDay: rules.ignoreHorizon ? "2100-01-01" : addDays(today, settings.bookingHorizonDays),
    notBefore: rules.ignoreLead ? Number.NEGATIVE_INFINITY : now.getTime() + settings.minLeadMinutes * 60_000,
  };
}

async function loadPlanDoctors(db: Db, serviceId: string | null, doctorId: string | null, fromKey: string, toKey: string) {
  return db.doctor.findMany({
    where: {
      isActive: true,
      ...(doctorId ? { id: doctorId } : {}),
      ...(serviceId ? { services: { some: { serviceId } } } : {}),
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      schedules: true,
      timeOff: {
        where: { endDate: { gte: dateKeyToDbDate(fromKey) }, startDate: { lte: dateKeyToDbDate(toKey) } },
        select: { startDate: true, endDate: true },
      },
    },
  }) as Promise<PlanDoctor[]>;
}

async function loadBusy(db: Db, doctorIds: string[], fromKey: string, toKey: string, excludeId?: string) {
  const rows = await db.appointment.findMany({
    where: {
      doctorId: { in: doctorIds },
      status: { in: [...ACTIVE_STATUSES] },
      startsAt: { lt: fromLocal(addDays(toKey, 1), 0) },
      endsAt: { gt: fromLocal(fromKey, 0) },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { doctorId: true, startsAt: true, endsAt: true },
  });
  const map = new Map<string, BusyInterval[]>();
  for (const r of rows) {
    const list = map.get(r.doctorId) ?? [];
    list.push({ start: r.startsAt.getTime(), end: r.endsAt.getTime() });
    map.set(r.doctorId, list);
  }
  return map;
}

function isOff(doctor: PlanDoctor, dateKey: string) {
  return doctor.timeOff.some((o) => dbDateToKey(o.startDate) <= dateKey && dateKey <= dbDateToKey(o.endDate));
}

/** Working window of a doctor on a date, or null if not working. */
function workingDay(doctor: PlanDoctor, dateKey: string) {
  if (isOff(doctor, dateKey)) return null;
  return doctor.schedules.find((s) => s.weekday === weekdayOf(dateKey)) ?? null;
}

function doctorSlots(
  doctor: PlanDoctor,
  dateKey: string,
  durationMin: number,
  stepMin: number,
  busy: BusyInterval[],
  notBefore: number,
) {
  const schedule = workingDay(doctor, dateKey);
  if (!schedule) return [];
  return computeDaySlots({ dateKey, schedule, durationMin, stepMin, busy, notBefore });
}

/**
 * Free start times for a service on a date. With `doctorId = null` ("any doctor")
 * a time is listed if at least one suitable doctor is free; `doctorIds` keeps
 * them in priority order.
 */
export async function getDaySlots(params: {
  serviceId: string;
  doctorId: string | null;
  dateKey: string;
  rules?: SlotRules;
  db?: Db;
}): Promise<DaySlot[]> {
  const db = params.db ?? prisma;
  const rules = params.rules ?? {};
  const settings = await getSettings();
  const window = bookingWindow(settings, rules);
  if (params.dateKey < window.firstDay || params.dateKey > window.lastDay) return [];

  const service = await db.service.findUnique({ where: { id: params.serviceId }, select: { durationMin: true } });
  if (!service) return [];

  const doctors = await loadPlanDoctors(db, params.serviceId, params.doctorId, params.dateKey, params.dateKey);
  if (!doctors.length) return [];
  const busy = await loadBusy(db, doctors.map((d) => d.id), params.dateKey, params.dateKey, rules.excludeAppointmentId);

  const byMinute = new Map<number, string[]>();
  for (const doctor of doctors) {
    const slots = doctorSlots(doctor, params.dateKey, service.durationMin, settings.slotStepMin, busy.get(doctor.id) ?? [], window.notBefore);
    for (const m of slots) byMinute.set(m, [...(byMinute.get(m) ?? []), doctor.id]);
  }
  return [...byMinute.entries()]
    .sort(([a], [b]) => a - b)
    .map(([minutes, doctorIds]) => ({ minutes, time: minutesToHHMM(minutes), doctorIds }));
}

/** Dates (within the booking window) that have at least one free slot. */
export async function getAvailableDates(params: {
  serviceId: string;
  doctorId: string | null;
  fromKey: string;
  toKey: string;
  rules?: SlotRules;
}): Promise<string[]> {
  const rules = params.rules ?? {};
  const settings = await getSettings();
  const window = bookingWindow(settings, rules);
  const from = params.fromKey < window.firstDay ? window.firstDay : params.fromKey;
  const to = params.toKey > window.lastDay ? window.lastDay : params.toKey;
  if (from > to) return [];

  const service = await prisma.service.findUnique({ where: { id: params.serviceId }, select: { durationMin: true } });
  if (!service) return [];
  const doctors = await loadPlanDoctors(prisma, params.serviceId, params.doctorId, from, to);
  if (!doctors.length) return [];
  const busy = await loadBusy(prisma, doctors.map((d) => d.id), from, to, rules.excludeAppointmentId);

  const result: string[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) {
    const free = doctors.some(
      (d) => doctorSlots(d, day, service.durationMin, settings.slotStepMin, busy.get(d.id) ?? [], window.notBefore).length > 0,
    );
    if (free) result.push(day);
  }
  return result;
}

export async function getMonthAvailability(params: { serviceId: string; doctorId: string | null; monthKey: string; rules?: SlotRules }) {
  const days = daysOfMonth(params.monthKey);
  const available = await getAvailableDates({ ...params, fromKey: days[0], toKey: days[days.length - 1] });
  let nearest: string | null = available[0] ?? null;
  if (!nearest) {
    // Look ahead across the whole booking window so the UI can jump there.
    const settings = await getSettings();
    const today = todayKey();
    const ahead = await getAvailableDates({
      ...params,
      fromKey: days[days.length - 1] < today ? today : days[0],
      toKey: addDays(today, settings.bookingHorizonDays),
    });
    nearest = ahead[0] ?? null;
  }
  return { available, nearest };
}

/** Exact availability check for one doctor (used inside the booking transaction). */
export async function isDoctorSlotFree(params: {
  db: Db;
  doctorId: string;
  dateKey: string;
  startMin: number;
  durationMin: number;
  rules?: SlotRules;
}): Promise<boolean> {
  const rules = params.rules ?? {};
  const settings = await getSettings();
  const window = bookingWindow(settings, rules);
  if (params.dateKey < window.firstDay || params.dateKey > window.lastDay) return false;
  // Flat, sequential queries: this runs inside a transaction, where Prisma's
  // parallel relation loading would multiplex one connection.
  const db = params.db;
  const active = await db.doctor.findFirst({ where: { id: params.doctorId, isActive: true }, select: { id: true } });
  if (!active) return false;
  const schedule = await db.doctorSchedule.findFirst({ where: { doctorId: params.doctorId, weekday: weekdayOf(params.dateKey) } });
  const day = dateKeyToDbDate(params.dateKey);
  const timeOff = await db.doctorTimeOff.findMany({
    where: { doctorId: params.doctorId, startDate: { lte: day }, endDate: { gte: day } },
    select: { startDate: true, endDate: true },
  });
  const doctor: PlanDoctor = { id: params.doctorId, schedules: schedule ? [schedule] : [], timeOff };
  const busy = await loadBusy(db, [doctor.id], params.dateKey, params.dateKey, rules.excludeAppointmentId);
  return doctorSlots(doctor, params.dateKey, params.durationMin, settings.slotStepMin, busy.get(doctor.id) ?? [], window.notBefore).includes(
    params.startMin,
  );
}

/** Admin override: only checks that the doctor has no overlapping active appointment. */
export async function hasOverlap(db: Db, doctorId: string, startsAt: Date, endsAt: Date, excludeId?: string) {
  const count = await db.appointment.count({
    where: {
      doctorId,
      status: { in: [...ACTIVE_STATUSES] },
      startsAt: { lt: endsAt },
      endsAt: { gt: startsAt },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
  });
  return count > 0;
}

// ── Free consultation: times come from the union of doctors' working hours ──

export async function getConsultationDates(monthKey: string): Promise<string[]> {
  const settings = await getSettings();
  const today = todayKey();
  const last = addDays(today, settings.bookingHorizonDays);
  const days = daysOfMonth(monthKey).filter((d) => d >= today && d <= last);
  if (!days.length) return [];
  const doctors = await loadPlanDoctors(prisma, null, null, days[0], days[days.length - 1]);
  const result: string[] = [];
  for (const day of days) {
    if ((await consultationTimesFor(doctors, day, settings)).length) result.push(day);
  }
  return result;
}

export async function getConsultationTimes(dateKey: string): Promise<string[]> {
  const settings = await getSettings();
  const doctors = await loadPlanDoctors(prisma, null, null, dateKey, dateKey);
  return consultationTimesFor(doctors, dateKey, settings);
}

async function consultationTimesFor(doctors: PlanDoctor[], dateKey: string, settings: Settings) {
  const minutes = new Set<number>();
  const notBefore = Date.now() + 30 * 60_000;
  for (const doctor of doctors) {
    const schedule = workingDay(doctor, dateKey);
    if (!schedule) continue;
    const slots = computeDaySlots({ dateKey, schedule, durationMin: 30, stepMin: settings.slotStepMin, busy: [], notBefore });
    slots.forEach((m) => minutes.add(m));
  }
  return [...minutes].sort((a, b) => a - b).map(minutesToHHMM);
}
