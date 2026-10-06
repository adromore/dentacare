import type { Locale } from "@/i18n/dictionaries";

export type LocalizedText = { uz: string; ru: string; en: string };
export type LocalizedList = { uz: string[]; ru: string[]; en: string[] };

/** Pick a translation from a JSON `{ uz, ru }` column, falling back to Uzbek. */
export function tr(value: unknown, locale: Locale): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") {
    const v = value as Record<string, unknown>;
    const picked = v[locale] ?? v.uz ?? Object.values(v)[0];
    return typeof picked === "string" ? picked : "";
  }
  return "";
}

export function trList(value: unknown, locale: Locale): string[] {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const v = value as Record<string, unknown>;
    const picked = (Array.isArray(v[locale]) && (v[locale] as unknown[]).length ? v[locale] : v.uz) as unknown;
    return Array.isArray(picked) ? picked.filter((x): x is string => typeof x === "string" && x.trim() !== "") : [];
  }
  return [];
}

export function asLocalizedText(value: unknown): LocalizedText {
  const v = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const str = (x: unknown) => (typeof x === "string" ? x : "");
  return { uz: str(v.uz), ru: str(v.ru), en: str(v.en) };
}

export function asLocalizedList(value: unknown): LocalizedList {
  const v = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const list = (x: unknown) => (Array.isArray(x) ? x.filter((s): s is string => typeof s === "string") : []);
  return { uz: list(v.uz), ru: list(v.ru), en: list(v.en) };
}
