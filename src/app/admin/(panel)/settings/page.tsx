import { getSettings } from "@/server/settings";
import { requireAdmin } from "@/server/auth/admin";
import { getBotStatus } from "@/server/telegram/setup";
import { appUrl } from "@/server/telegram/api";
import type { ClinicStat } from "@/server/defaults";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { SettingsForm } from "@/components/admin/settings-form";
import type { SettingsInput } from "@/app/admin/actions/settings";
import { asLocalizedText } from "@/lib/localized";
import { formatPhone } from "@/lib/phone";

export const metadata = { title: "Sozlamalar" };

export default async function SettingsPage() {
  const [s, bot, admin] = await Promise.all([getSettings(), getBotStatus(), requireAdmin()]);
  const stats = (Array.isArray(s.stats) ? (s.stats as unknown as ClinicStat[]) : []).map((x) => ({
    value: String(x.value ?? ""),
    label: asLocalizedText(x.label),
  }));
  while (stats.length < 4) stats.push({ value: "", label: { uz: "", ru: "", en: "" } });

  const initial: SettingsInput = {
    clinicName: s.clinicName,
    phone: formatPhone(s.phone),
    telegramUsername: s.telegramUsername ?? "",
    instagram: s.instagram ?? "",
    address: asLocalizedText(s.address),
    workingHours: asLocalizedText(s.workingHours),
    mapUrl: s.mapUrl ?? "",
    mapEmbedUrl: s.mapEmbedUrl ?? "",
    stats: stats.slice(0, 4),
    autoConfirm: s.autoConfirm,
    slotStepMin: s.slotStepMin,
    bookingHorizonDays: s.bookingHorizonDays,
    minLeadMinutes: s.minLeadMinutes,
    cancelCutoffHours: s.cancelCutoffHours,
    reminderHours: s.reminderHours.join(", "),
    adminChatId: s.adminChatId ?? "",
  };

  return (
    <>
      <AdminPageHeader title="Sozlamalar" subtitle="Klinika maʼlumotlari, qabul qoidalari va Telegram" />
      <SettingsForm initial={initial} bot={bot} appUrl={appUrl()} adminTelegramLinked={Boolean(admin.telegramId)} />
    </>
  );
}
