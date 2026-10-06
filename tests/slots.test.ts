import { describe, expect, it } from "vitest";
import { computeDaySlots, groupSlots } from "@/lib/slots";
import { addDays, fromLocal, hhmmToMinutes, minutesToHHMM, toDateKey, toLocalMinutes, weekdayOf } from "@/lib/time";
import { formatPhone, maskPhoneInput, normalizePhone } from "@/lib/phone";

const schedule = { startMin: 9 * 60, endMin: 18 * 60, breakStartMin: 13 * 60, breakEndMin: 14 * 60 };
const times = (mins: number[]) => mins.map(minutesToHHMM);

describe("time (Asia/Tashkent, UTC+5)", () => {
  it("converts local date + minutes to UTC and back", () => {
    const d = fromLocal("2026-10-15", 10 * 60);
    expect(d.toISOString()).toBe("2026-10-15T05:00:00.000Z");
    expect(toDateKey(d)).toBe("2026-10-15");
    expect(toLocalMinutes(d)).toBe(600);
  });

  it("handles the local day boundary", () => {
    // 21:30 UTC is already the next day in Tashkent
    expect(toDateKey(new Date("2026-10-14T21:30:00Z"))).toBe("2026-10-15");
  });

  it("computes weekdays (1 = Monday) and adds days across months", () => {
    expect(weekdayOf("2026-10-12")).toBe(1);
    expect(weekdayOf("2026-10-18")).toBe(7);
    expect(addDays("2026-10-31", 1)).toBe("2026-11-01");
    expect(hhmmToMinutes("09:30")).toBe(570);
  });
});

describe("computeDaySlots", () => {
  it("lists 30-minute slots inside working hours, skipping the break", () => {
    const slots = computeDaySlots({ dateKey: "2026-10-15", schedule, durationMin: 30, stepMin: 30, busy: [], notBefore: 0 });
    expect(times(slots)).toContain("09:00");
    expect(times(slots)).toContain("12:30");
    expect(times(slots)).not.toContain("13:00");
    expect(times(slots)).not.toContain("13:30");
    expect(times(slots)).toContain("17:30");
    expect(slots).toHaveLength(16);
  });

  it("does not let a long service run into the break or past closing", () => {
    const slots = times(computeDaySlots({ dateKey: "2026-10-15", schedule, durationMin: 90, stepMin: 30, busy: [], notBefore: 0 }));
    expect(slots).toContain("11:30");
    expect(slots).not.toContain("12:00"); // 12:00–13:30 crosses the break
    expect(slots).toContain("16:30");
    expect(slots).not.toContain("17:00"); // would end at 18:30
  });

  it("excludes slots overlapping existing appointments", () => {
    const busy = [{ start: fromLocal("2026-10-15", 600).getTime(), end: fromLocal("2026-10-15", 660).getTime() }];
    const slots = times(computeDaySlots({ dateKey: "2026-10-15", schedule, durationMin: 60, stepMin: 30, busy, notBefore: 0 }));
    expect(slots).toContain("09:00"); // 09:00–10:00 touches but does not overlap
    expect(slots).not.toContain("09:30");
    expect(slots).not.toContain("10:00");
    expect(slots).not.toContain("10:30");
    expect(slots).toContain("11:00");
  });

  it("respects the earliest bookable moment", () => {
    const notBefore = fromLocal("2026-10-15", 15 * 60).getTime();
    const slots = times(computeDaySlots({ dateKey: "2026-10-15", schedule, durationMin: 30, stepMin: 30, busy: [], notBefore }));
    expect(slots[0]).toBe("15:00");
  });

  it("groups slots into morning / afternoon / evening", () => {
    const g = groupSlots([540, 600, 780, 900, 960, 1050]);
    expect(times(g.morning)).toEqual(["09:00", "10:00"]);
    expect(times(g.afternoon)).toEqual(["13:00", "15:00"]);
    expect(times(g.evening)).toEqual(["16:00", "17:30"]);
  });
});

describe("phone", () => {
  it("normalizes Uzbek numbers", () => {
    expect(normalizePhone("+998 90 123 45 67")).toBe("+998901234567");
    expect(normalizePhone("90 123 45 67")).toBe("+998901234567");
    expect(normalizePhone("998901234567")).toBe("+998901234567");
    expect(normalizePhone("+7 900 123 45 67")).toBeNull();
    expect(normalizePhone("12345")).toBeNull();
  });

  it("formats and masks", () => {
    expect(formatPhone("+998901234567")).toBe("+998 90 123 45 67");
    expect(maskPhoneInput("+998 901")).toBe("+998 90 1");
    expect(maskPhoneInput("+998 99 812 34 56")).toBe("+998 99 812 34 56");
    expect(maskPhoneInput("")).toBe("+998");
  });
});
