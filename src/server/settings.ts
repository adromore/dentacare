import { cache } from "react";
import { prisma } from "./db";
import { DEFAULT_SETTINGS, type ClinicStat } from "./defaults";
import type { Locale } from "@/i18n/dictionaries";
import { tr } from "@/lib/localized";

export const getSettings = cache(async () => {
  const existing = await prisma.settings.findUnique({ where: { id: 1 } });
  if (existing) return existing;
  return prisma.settings.upsert({ where: { id: 1 }, update: {}, create: { id: 1, ...DEFAULT_SETTINGS } });
});

export type Settings = Awaited<ReturnType<typeof getSettings>>;

/** Serializable, localized clinic info for client components. */
export type ClinicInfo = {
  name: string;
  phone: string;
  telegramUsername: string | null;
  instagram: string | null;
  address: string;
  workingHours: string;
  mapUrl: string | null;
  mapEmbedUrl: string | null;
  stats: { value: string; label: string }[];
};

export function toClinicInfo(s: Settings, locale: Locale): ClinicInfo {
  const stats = (Array.isArray(s.stats) ? (s.stats as unknown as ClinicStat[]) : []).map((x) => ({
    value: String(x?.value ?? ""),
    label: tr(x?.label, locale),
  }));
  return {
    name: s.clinicName,
    phone: s.phone,
    telegramUsername: s.telegramUsername,
    instagram: s.instagram,
    address: tr(s.address, locale),
    workingHours: tr(s.workingHours, locale),
    mapUrl: s.mapUrl,
    mapEmbedUrl: s.mapEmbedUrl,
    stats,
  };
}
