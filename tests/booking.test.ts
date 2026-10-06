// Integration tests — need the database (npm run db:local && npm run db:seed).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/server/db";
import { getDaySlots, getAvailableDates } from "@/server/availability";
import { cancelAppointment, createAppointment, rescheduleAppointment } from "@/server/booking";
import { AppError } from "@/server/errors";
import { addDays, todayKey } from "@/lib/time";

const PHONES = ["+998900000001", "+998900000002", "+998900000003"];
let serviceId: string;
let doctorId: string;
let dateKey: string;

async function cleanup() {
  const clients = await prisma.client.findMany({ where: { phone: { in: PHONES } }, select: { id: true } });
  await prisma.appointment.deleteMany({ where: { clientId: { in: clients.map((c) => c.id) } } });
  await prisma.client.deleteMany({ where: { phone: { in: PHONES } } });
}

beforeAll(async () => {
  await cleanup();
  const service = await prisma.service.findUniqueOrThrow({ where: { slug: "tish-tozalash" } });
  serviceId = service.id;
  const doctor = await prisma.doctor.findFirstOrThrow({ where: { name: { contains: "Bekov" } } });
  doctorId = doctor.id;
  const dates = await getAvailableDates({ serviceId, doctorId, fromKey: addDays(todayKey(), 2), toKey: addDays(todayKey(), 20) });
  dateKey = dates[0];
});

afterAll(async () => {
  await cleanup();
  await prisma.$disconnect();
});

const base = () => ({ serviceId, doctorId, dateKey, source: "WEB" as const });

describe("booking", () => {
  it("allows only one of two parallel bookings for the same slot", async () => {
    const [slot] = await getDaySlots({ serviceId, doctorId, dateKey });
    expect(slot).toBeDefined();
    const results = await Promise.allSettled([
      createAppointment({ ...base(), time: slot.time, name: "Test One", phone: PHONES[0] }),
      createAppointment({ ...base(), time: slot.time, name: "Test Two", phone: PHONES[1] }),
    ]);
    const ok = results.filter((r) => r.status === "fulfilled");
    const failed = results.filter((r) => r.status === "rejected") as PromiseRejectedResult[];
    expect(ok).toHaveLength(1);
    expect(failed).toHaveLength(1);
    expect(failed[0].reason).toBeInstanceOf(AppError);
    expect((failed[0].reason as AppError).code).toBe("SLOT_TAKEN");

    const after = await getDaySlots({ serviceId, doctorId, dateKey });
    expect(after.map((s) => s.time)).not.toContain(slot.time);
  });

  it("books 'any doctor' with the first free suitable doctor", async () => {
    const slots = await getDaySlots({ serviceId, doctorId: null, dateKey });
    const slot = slots[slots.length - 1];
    const appt = await createAppointment({ ...base(), doctorId: null, time: slot.time, name: "Test Any", phone: PHONES[2] });
    expect(slot.doctorIds).toContain(appt.doctorId);
  });

  it("reschedules and frees the old slot; cancelling frees the new one", async () => {
    const slots = await getDaySlots({ serviceId, doctorId, dateKey });
    const appt = await createAppointment({ ...base(), time: slots[1].time, name: "Test Move", phone: PHONES[0] });
    const target = slots[2].time;
    const moved = await rescheduleAppointment(appt.id, { dateKey, time: target }, { kind: "client" });
    expect(moved.status).toBe("NEW");

    let now = (await getDaySlots({ serviceId, doctorId, dateKey })).map((s) => s.time);
    expect(now).toContain(slots[1].time);
    expect(now).not.toContain(target);

    await cancelAppointment(appt.id, "CLIENT");
    now = (await getDaySlots({ serviceId, doctorId, dateKey })).map((s) => s.time);
    expect(now).toContain(target);
  });

  it("rejects invalid phone numbers and times outside the schedule", async () => {
    await expect(createAppointment({ ...base(), time: "10:00", name: "X Y", phone: "123" })).rejects.toMatchObject({ code: "INVALID_PHONE" });
    await expect(createAppointment({ ...base(), time: "03:00", name: "Test", phone: PHONES[1] })).rejects.toMatchObject({ code: "SLOT_TAKEN" });
  });
});
