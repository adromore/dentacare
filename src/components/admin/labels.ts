export const STATUS_LABELS: Record<string, string> = {
  NEW: "Yangi",
  CONFIRMED: "Tasdiqlangan",
  COMPLETED: "Yakunlangan",
  CANCELLED: "Bekor qilingan",
  NO_SHOW: "Kelmadi",
};

export const SOURCE_LABELS: Record<string, string> = {
  TELEGRAM: "Telegram",
  WEB: "Web sayt",
  ADMIN: "Admin",
};

export const CATEGORY_LABELS: Record<string, string> = {
  hygiene: "Gigiyena",
  therapy: "Terapiya",
  surgery: "Jarrohlik / Implantatsiya",
  orthodontics: "Ortodontiya",
  aesthetic: "Estetika",
  kids: "Bolalar",
  diagnostics: "Diagnostika / Konsultatsiya",
};

export const WEEKDAYS = ["Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba", "Yakshanba"];
export const WEEKDAYS_SHORT = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"];
const MONTHS = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"];

/** "15-okt, Pa" */
export function shortDate(dateKey: string) {
  const [, m, d] = dateKey.split("-").map(Number);
  const wd = new Date(`${dateKey}T00:00:00Z`).getUTCDay();
  return `${d}-${MONTHS[m - 1]}, ${WEEKDAYS_SHORT[wd === 0 ? 6 : wd - 1]}`;
}
