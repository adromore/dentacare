import type { Dict } from "@/i18n/dictionaries";
import { addDays, todayKey, weekdayOf } from "./time";
import { formatNumber } from "./utils";

export type PriceTypeValue = "FIXED" | "FROM" | "FREE";

export function formatPrice(priceType: PriceTypeValue, price: number, t: Dict): string {
  if (priceType === "FREE" || price <= 0) return t.common.free;
  const amount = `${formatNumber(price)} ${t.common.currency}`;
  return priceType === "FROM" ? t.common.fromPrice(amount) : amount;
}

/** "15-oktabr, Payshanba" / "15 октября, Четверг" — with "Bugun"/"Ertaga" for near dates. */
export function formatDateHuman(dateKey: string, t: Dict, now = new Date()): string {
  const [, m, d] = dateKey.split("-").map(Number);
  const today = todayKey(now);
  const prefix =
    dateKey === today ? t.common.today : dateKey === addDays(today, 1) ? t.common.tomorrow : t.calendar.weekdays[weekdayOf(dateKey) - 1];
  return `${t.calendar.dayMonth(d, m)}, ${prefix}`;
}

/** "15-oktabr 2026" / "15 октября 2026" */
export function formatDateLong(dateKey: string, t: Dict): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  return `${t.calendar.dayMonth(d, m)} ${y}`;
}
