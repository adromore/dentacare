// Pure slot computation — shared by the booking API, admin panel and tests.
import { fromLocal } from "./time";

export type DaySchedule = {
  startMin: number;
  endMin: number;
  breakStartMin: number | null;
  breakEndMin: number | null;
};

/** Busy interval in epoch milliseconds. */
export type BusyInterval = { start: number; end: number };

/**
 * Start minutes (since local midnight) at which a service of `durationMin`
 * fits into the doctor's working day: inside working hours, not across the
 * break, not overlapping busy intervals and not earlier than `notBefore`.
 */
export function computeDaySlots(args: {
  dateKey: string;
  schedule: DaySchedule;
  durationMin: number;
  stepMin: number;
  busy: BusyInterval[];
  notBefore: number;
}): number[] {
  const { dateKey, schedule, durationMin, stepMin, busy, notBefore } = args;
  const slots: number[] = [];
  const step = Math.max(5, stepMin);
  for (let t = schedule.startMin; t + durationMin <= schedule.endMin; t += step) {
    const end = t + durationMin;
    if (schedule.breakStartMin != null && schedule.breakEndMin != null) {
      if (t < schedule.breakEndMin && end > schedule.breakStartMin) continue;
    }
    const start = fromLocal(dateKey, t).getTime();
    if (start < notBefore) continue;
    const finish = start + durationMin * 60_000;
    if (busy.some((b) => start < b.end && finish > b.start)) continue;
    slots.push(t);
  }
  return slots;
}

export type SlotGroups = { morning: number[]; afternoon: number[]; evening: number[] };

/** Morning < 12:00 ≤ afternoon < 16:00 ≤ evening */
export function groupSlots(minutes: number[]): SlotGroups {
  return {
    morning: minutes.filter((m) => m < 12 * 60),
    afternoon: minutes.filter((m) => m >= 12 * 60 && m < 16 * 60),
    evening: minutes.filter((m) => m >= 16 * 60),
  };
}
