// Read models for the admin panel (Uzbek labels).
import { prisma } from "./db";
import { tr } from "@/lib/localized";
import { addDays, dbDateToKey, formatTime, fromLocal, toDateKey, todayKey } from "@/lib/time";
import type { Appointment, Consultation, Doctor, Service } from "@/generated/prisma/client";

export type AdminAppointment = {
  id: string;
  code: string;
  dateKey: string;
  time: string;
  endTime: string;
  status: string;
  source: string;
  patientName: string;
  patientPhone: string;
  telegramUsername: string | null;
  comment: string | null;
  adminNote: string | null;
  cancelledBy: string | null;
  clientId: string;
  service: { id: string; name: string; durationMin: number };
  doctor: { id: string; name: string; photoUrl: string | null };
  createdAt: string;
};

export function toAdminAppointment(a: Appointment & { service: Service; doctor: Doctor }): AdminAppointment {
  return {
    id: a.id,
    code: a.code,
    dateKey: toDateKey(a.startsAt),
    time: formatTime(a.startsAt),
    endTime: formatTime(a.endsAt),
    status: a.status,
    source: a.source,
    patientName: a.patientName,
    patientPhone: a.patientPhone,
    telegramUsername: a.telegramUsername,
    comment: a.comment,
    adminNote: a.adminNote,
    cancelledBy: a.cancelledBy,
    clientId: a.clientId,
    service: { id: a.service.id, name: tr(a.service.name, "uz"), durationMin: a.service.durationMin },
    doctor: { id: a.doctor.id, name: a.doctor.name, photoUrl: a.doctor.photoUrl },
    createdAt: a.createdAt.toISOString(),
  };
}

export type AdminConsultation = {
  id: string;
  name: string;
  phone: string;
  dateKey: string;
  time: string;
  comment: string | null;
  status: string;
  source: string;
  appointmentId: string | null;
  clientId: string | null;
  createdAt: string;
};

export function toAdminConsultation(c: Consultation): AdminConsultation {
  return {
    id: c.id,
    name: c.name,
    phone: c.phone,
    dateKey: dbDateToKey(c.preferredDate),
    time: c.preferredTime,
    comment: c.comment,
    status: c.status,
    source: c.source,
    appointmentId: c.appointmentId,
    clientId: c.clientId,
    createdAt: c.createdAt.toISOString(),
  };
}

/** Lists for selects in admin forms. */
export async function getAdminCatalog() {
  const [services, doctors] = await Promise.all([
    prisma.service.findMany({ orderBy: [{ isActive: "desc" }, { sortOrder: "asc" }] }),
    prisma.doctor.findMany({
      orderBy: [{ isActive: "desc" }, { sortOrder: "asc" }],
      include: { services: { select: { serviceId: true } } },
    }),
  ]);
  return {
    services: services.map((s) => ({ id: s.id, name: tr(s.name, "uz"), durationMin: s.durationMin, isActive: s.isActive })),
    doctors: doctors.map((d) => ({
      id: d.id,
      name: d.name,
      isActive: d.isActive,
      serviceIds: d.services.map((x) => x.serviceId),
    })),
  };
}

export type AdminCatalog = Awaited<ReturnType<typeof getAdminCatalog>>;

const include = { service: true, doctor: true } as const;

export async function getDashboard() {
  const today = todayKey();
  const dayStart = fromLocal(today, 0);
  const dayEnd = fromLocal(addDays(today, 1), 0);
  const weekStart = fromLocal(addDays(today, -6), 0);
  const now = new Date();

  const [todayRows, newCount, consultationCount, clientCount, week, pendingAppointments, pendingConsultations] = await Promise.all([
    prisma.appointment.findMany({ where: { startsAt: { gte: dayStart, lt: dayEnd } }, include, orderBy: { startsAt: "asc" } }),
    prisma.appointment.count({ where: { status: "NEW", startsAt: { gte: now } } }),
    prisma.consultation.count({ where: { status: "NEW" } }),
    prisma.client.count(),
    prisma.appointment.findMany({
      where: { startsAt: { gte: weekStart, lt: dayEnd }, status: { not: "CANCELLED" } },
      select: { startsAt: true },
    }),
    prisma.appointment.findMany({ where: { status: "NEW", startsAt: { gte: now } }, include, orderBy: { startsAt: "asc" }, take: 5 }),
    prisma.consultation.findMany({ where: { status: "NEW" }, orderBy: { createdAt: "desc" }, take: 5 }),
  ]);

  const byDay = new Map<string, number>();
  for (let i = 6; i >= 0; i--) byDay.set(addDays(today, -i), 0);
  for (const a of week) {
    const key = toDateKey(a.startsAt);
    if (byDay.has(key)) byDay.set(key, (byDay.get(key) ?? 0) + 1);
  }

  return {
    today,
    kpi: {
      today: todayRows.filter((a) => a.status !== "CANCELLED").length,
      newAppointments: newCount,
      consultations: consultationCount,
      clients: clientCount,
    },
    last7: [...byDay.entries()].map(([dateKey, count]) => ({ dateKey, count })),
    todayAppointments: todayRows.map(toAdminAppointment),
    pendingAppointments: pendingAppointments.map(toAdminAppointment),
    pendingConsultations: pendingConsultations.map(toAdminConsultation),
  };
}

export type AdminClientRow = {
  id: string;
  name: string;
  phone: string;
  telegramUsername: string | null;
  telegramLinked: boolean;
  appointmentsCount: number;
  lastVisit: string | null;
  createdAt: string;
};

export async function getClientRows(search: string, page: number, pageSize = 30) {
  const q = search.trim();
  const digits = q.replace(/\D/g, "");
  const where = q
    ? {
        OR: [
          { name: { contains: q, mode: "insensitive" as const } },
          { telegramUsername: { contains: q.replace(/^@/, ""), mode: "insensitive" as const } },
          ...(digits.length >= 3 ? [{ phone: { contains: digits } }] : []),
        ],
      }
    : {};
  const [total, rows] = await Promise.all([
    prisma.client.count({ where }),
    prisma.client.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        _count: { select: { appointments: true } },
        appointments: {
          where: { status: { in: ["COMPLETED", "CONFIRMED", "NEW"] }, startsAt: { lte: new Date() } },
          orderBy: { startsAt: "desc" },
          take: 1,
          select: { startsAt: true },
        },
      },
    }),
  ]);
  return {
    total,
    rows: rows.map(
      (c): AdminClientRow => ({
        id: c.id,
        name: c.name,
        phone: c.phone,
        telegramUsername: c.telegramUsername,
        telegramLinked: Boolean(c.telegramId),
        appointmentsCount: c._count.appointments,
        lastVisit: c.appointments[0] ? toDateKey(c.appointments[0].startsAt) : null,
        createdAt: c.createdAt.toISOString(),
      }),
    ),
  };
}

export async function getClientDetail(id: string) {
  const client = await prisma.client.findUnique({
    where: { id },
    include: {
      appointments: { include, orderBy: { startsAt: "desc" } },
      consultations: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!client) return null;
  const now = Date.now();
  const appointments = client.appointments.map(toAdminAppointment);
  return {
    client: {
      id: client.id,
      name: client.name,
      phone: client.phone,
      telegramUsername: client.telegramUsername,
      telegramLinked: Boolean(client.telegramId),
      note: client.note,
      locale: client.locale,
      createdAt: client.createdAt.toISOString(),
    },
    upcoming: appointments.filter((_, i) => client.appointments[i].startsAt.getTime() >= now).reverse(),
    past: appointments.filter((_, i) => client.appointments[i].startsAt.getTime() < now),
    consultations: client.consultations.map(toAdminConsultation),
  };
}
