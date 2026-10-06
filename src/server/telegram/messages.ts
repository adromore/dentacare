// Telegram message texts (HTML parse mode). Customer messages follow the client's
// language; admin messages are in Uzbek.
import { isLocale, type Locale } from "@/i18n/dictionaries";
import { tr } from "@/lib/localized";
import { formatPhone } from "@/lib/phone";
import { addDays, dbDateToKey, formatDateDots, formatTime, toDateKey, todayKey } from "@/lib/time";
import { escapeHtml } from "@/lib/utils";
import type { Appointment, Client, Consultation, Doctor, Service } from "@/generated/prisma/client";

export type AppointmentFull = Appointment & { doctor: Doctor; service: Service; client: Client };

const e = escapeHtml;

export function clientLocale(client: { locale: string } | null | undefined): Locale {
  return client && isLocale(client.locale) ? client.locale : "uz";
}

const L = {
  uz: {
    service: "Xizmat",
    doctor: "Shifokor",
    date: "Sana",
    time: "Vaqt",
    address: "Manzil",
    code: "Qabul raqami",
    preferredTime: "Qulay vaqt",
    pendingTitle: "🦷 <b>Qabulga yozildingiz!</b>",
    pendingFooter: "Klinika tez orada qabulingizni tasdiqlaydi.",
    confirmedTitle: "🦷 <b>Qabulingiz tasdiqlandi!</b>",
    confirmedFooter: "Sizni kutamiz 💙",
    rescheduledTitle: "🔄 <b>Qabul vaqti oʻzgartirildi</b>",
    rescheduledPending: "Klinika yangi vaqtni tasdiqlaydi.",
    cancelledClinicTitle: "❌ <b>Qabulingiz bekor qilindi</b>",
    cancelledClientTitle: "Qabulingiz bekor qilindi.",
    questions: (phone: string) => `Savollar boʻlsa: ${phone}`,
    reminderTitle: "⏰ <b>Qabul eslatmasi</b>",
    reminderWhen: (day: string, time: string) => `${day} soat <b>${time}</b> da qabulingiz bor.`,
    today: "Bugun",
    tomorrow: "Ertaga",
    consultTitle: "🦷 <b>Konsultatsiya soʻrovingiz qabul qilindi!</b>",
    consultFooter: "Administrator tez orada siz bilan bogʻlanadi.",
    consultConfirmedTitle: "✅ <b>Bepul konsultatsiya tasdiqlandi</b>",
    consultCancelledTitle: "Konsultatsiya soʻrovingiz bekor qilindi.",
    seeYou: "Sizni kutamiz 💙",
  },
  ru: {
    service: "Услуга",
    doctor: "Врач",
    date: "Дата",
    time: "Время",
    address: "Адрес",
    code: "Номер записи",
    preferredTime: "Удобное время",
    pendingTitle: "🦷 <b>Вы записаны на приём!</b>",
    pendingFooter: "Клиника скоро подтвердит вашу запись.",
    confirmedTitle: "🦷 <b>Ваша запись подтверждена!</b>",
    confirmedFooter: "Ждём вас 💙",
    rescheduledTitle: "🔄 <b>Время записи изменено</b>",
    rescheduledPending: "Клиника подтвердит новое время.",
    cancelledClinicTitle: "❌ <b>Ваша запись отменена</b>",
    cancelledClientTitle: "Ваша запись отменена.",
    questions: (phone: string) => `Вопросы: ${phone}`,
    reminderTitle: "⏰ <b>Напоминание о приёме</b>",
    reminderWhen: (day: string, time: string) => `${day} в <b>${time}</b> у вас приём.`,
    today: "Сегодня",
    tomorrow: "Завтра",
    consultTitle: "🦷 <b>Заявка на консультацию принята!</b>",
    consultFooter: "Администратор скоро свяжется с вами.",
    consultConfirmedTitle: "✅ <b>Бесплатная консультация подтверждена</b>",
    consultCancelledTitle: "Ваша заявка на консультацию отменена.",
    seeYou: "Ждём вас 💙",
  },
  en: {
    service: "Service",
    doctor: "Doctor",
    date: "Date",
    time: "Time",
    address: "Address",
    code: "Booking number",
    preferredTime: "Preferred time",
    pendingTitle: "🦷 <b>You are booked!</b>",
    pendingFooter: "The clinic will confirm your appointment shortly.",
    confirmedTitle: "🦷 <b>Your appointment is confirmed!</b>",
    confirmedFooter: "See you soon 💙",
    rescheduledTitle: "🔄 <b>Appointment time changed</b>",
    rescheduledPending: "The clinic will confirm the new time.",
    cancelledClinicTitle: "❌ <b>Your appointment has been cancelled</b>",
    cancelledClientTitle: "Your appointment has been cancelled.",
    questions: (phone: string) => `Questions: ${phone}`,
    reminderTitle: "⏰ <b>Appointment reminder</b>",
    reminderWhen: (day: string, time: string) => `${day} at <b>${time}</b> you have an appointment.`,
    today: "Today",
    tomorrow: "Tomorrow",
    consultTitle: "🦷 <b>Your consultation request has been received!</b>",
    consultFooter: "Our administrator will contact you shortly.",
    consultConfirmedTitle: "✅ <b>Free consultation confirmed</b>",
    consultCancelledTitle: "Your consultation request has been cancelled.",
    seeYou: "See you soon 💙",
  },
} satisfies Record<Locale, unknown>;

function details(a: AppointmentFull, locale: Locale) {
  const l = L[locale];
  return [
    `${l.service}: <b>${e(tr(a.service.name, locale))}</b>`,
    `${l.doctor}: <b>${e(a.doctor.name)}</b>`,
    `${l.date}: <b>${formatDateDots(toDateKey(a.startsAt))}</b>`,
    `${l.time}: <b>${formatTime(a.startsAt)}</b>`,
  ].join("\n");
}

export const clientMessages = {
  created(a: AppointmentFull) {
    const locale = clientLocale(a.client);
    const l = L[locale];
    return a.status === "CONFIRMED"
      ? `${l.confirmedTitle}\n\n${details(a, locale)}\n\n${l.confirmedFooter}`
      : `${l.pendingTitle}\n\n${details(a, locale)}\n\n${l.pendingFooter}`;
  },
  confirmed(a: AppointmentFull) {
    const locale = clientLocale(a.client);
    const l = L[locale];
    return `${l.confirmedTitle}\n\n${details(a, locale)}\n\n${l.confirmedFooter}`;
  },
  rescheduled(a: AppointmentFull) {
    const locale = clientLocale(a.client);
    const l = L[locale];
    const footer = a.status === "NEW" ? l.rescheduledPending : l.seeYou;
    return `${l.rescheduledTitle}\n\n${details(a, locale)}\n\n${footer}`;
  },
  cancelled(a: AppointmentFull, clinicPhone: string) {
    const locale = clientLocale(a.client);
    const l = L[locale];
    if (a.cancelledBy === "CLIENT") return `${l.cancelledClientTitle}\n\n${details(a, locale)}`;
    return `${l.cancelledClinicTitle}\n\n${details(a, locale)}\n\n${l.questions(formatPhone(clinicPhone))}`;
  },
  reminder(a: AppointmentFull, address: unknown) {
    const locale = clientLocale(a.client);
    const l = L[locale];
    const dateKey = toDateKey(a.startsAt);
    const today = todayKey();
    const day = dateKey === today ? l.today : dateKey === addDays(today, 1) ? l.tomorrow : formatDateDots(dateKey);
    return [
      l.reminderTitle,
      "",
      l.reminderWhen(day, formatTime(a.startsAt)),
      "",
      details(a, locale),
      `${l.address}: ${e(tr(address, locale))}`,
      "",
      l.seeYou,
    ].join("\n");
  },
  consultationReceived(c: Consultation, client: Client | null) {
    const locale = clientLocale(client);
    const l = L[locale];
    return `${l.consultTitle}\n\n${l.date}: <b>${formatDateDots(dbDateToKey(c.preferredDate))}</b>\n${l.preferredTime}: <b>${c.preferredTime}</b>\n\n${l.consultFooter}`;
  },
  consultationStatus(c: Consultation, client: Client | null) {
    const locale = clientLocale(client);
    const l = L[locale];
    if (c.status === "CANCELLED") return l.consultCancelledTitle;
    return `${l.consultConfirmedTitle}\n\n${l.date}: <b>${formatDateDots(dbDateToKey(c.preferredDate))}</b>\n${l.time}: <b>${c.preferredTime}</b>\n\n${l.seeYou}`;
  },
};

const SOURCE: Record<string, string> = { TELEGRAM: "Telegram Mini App", WEB: "Web sayt", ADMIN: "Admin panel" };

function adminDetails(a: AppointmentFull) {
  return [
    `👤 ${e(a.patientName)}`,
    `📞 ${formatPhone(a.patientPhone)}${a.telegramUsername ? ` · @${e(a.telegramUsername)}` : ""}`,
    `🩺 ${e(tr(a.service.name, "uz"))}`,
    `👨‍⚕️ ${e(a.doctor.name)}`,
    `📅 ${formatDateDots(toDateKey(a.startsAt))}, ${formatTime(a.startsAt)}`,
    ...(a.comment ? [`📝 ${e(a.comment)}`] : []),
  ].join("\n");
}

export const adminMessages = {
  newAppointment(a: AppointmentFull) {
    const head = a.status === "NEW" ? "🆕 <b>Yangi qabul</b>" : "✅ <b>Yangi qabul (avto-tasdiqlangan)</b>";
    return `${head} · ${a.code}\n\n${adminDetails(a)}\n\nManba: ${SOURCE[a.source]}`;
  },
  clientCancelled(a: AppointmentFull) {
    return `❌ <b>Mijoz qabulni bekor qildi</b> · ${a.code}\n\n${adminDetails(a)}`;
  },
  clientRescheduled(a: AppointmentFull) {
    return `🔄 <b>Mijoz qabulni koʻchirdi</b> · ${a.code}\n\n${adminDetails(a)}`;
  },
  newConsultation(c: Consultation) {
    return [
      "🦷 <b>Bepul konsultatsiya soʻrovi</b>",
      "",
      `👤 ${e(c.name)}`,
      `📞 ${formatPhone(c.phone)}`,
      `📅 ${formatDateDots(dbDateToKey(c.preferredDate))}, qulay vaqt: ${c.preferredTime}`,
      ...(c.comment ? [`📝 ${e(c.comment)}`] : []),
      "",
      `Manba: ${SOURCE[c.source]}`,
    ].join("\n");
  },
  statusStamp(status: string, by?: string) {
    const label: Record<string, string> = {
      CONFIRMED: "✅ Tasdiqlandi",
      CANCELLED: "❌ Bekor qilindi",
      COMPLETED: "☑️ Yakunlandi",
      NO_SHOW: "🚫 Kelmadi",
    };
    return `\n\n<b>${label[status] ?? status}</b>${by ? ` — ${e(by)}` : ""}`;
  },
};
