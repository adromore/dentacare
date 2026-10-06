// Telegram notifications for customers and the clinic's admin chat.
// Every attempt is logged in `notifications` (SENT / FAILED / SKIPPED).
import { prisma } from "./db";
import { getSettings } from "./settings";
import { appointmentInclude } from "./booking";
import { adminMessages, clientMessages, type AppointmentFull } from "./telegram/messages";
import { appUrl, botToken, publicHttps, sendMessage, type InlineKeyboard } from "./telegram/api";

type Delivery = {
  type: string;
  recipient: "client" | "admin";
  chatId: string | null;
  text: string;
  replyMarkup?: InlineKeyboard;
  appointmentId?: string;
  consultationId?: string;
  dedupeKey?: string;
};

/** Sends (or logs as skipped/failed) one message. Returns true only if Telegram accepted it. */
async function deliver(d: Delivery): Promise<boolean> {
  if (d.dedupeKey && (await prisma.notification.findUnique({ where: { dedupeKey: d.dedupeKey }, select: { id: true } }))) return false;

  let status: "SENT" | "FAILED" | "SKIPPED" = "SENT";
  let error: string | null = null;
  if (!botToken()) {
    status = "SKIPPED";
    error = "TELEGRAM_BOT_TOKEN is not configured";
  } else if (!d.chatId) {
    status = "SKIPPED";
    error = d.recipient === "admin" ? "Admin chat is not configured" : "Client has no Telegram chat";
  } else {
    try {
      await sendMessage(d.chatId, d.text, d.replyMarkup);
    } catch (err) {
      status = "FAILED";
      error = err instanceof Error ? err.message : String(err);
    }
  }

  if (status !== "SENT" && process.env.NODE_ENV !== "production") {
    console.info(`[notify] ${d.type} → ${d.recipient} (${status}: ${error})\n${d.text.replace(/<[^>]+>/g, "")}\n`);
  }

  try {
    await prisma.notification.create({
      data: {
        type: d.type,
        recipient: d.recipient,
        chatId: d.chatId,
        appointmentId: d.appointmentId,
        consultationId: d.consultationId,
        status,
        text: d.text,
        error,
        dedupeKey: d.dedupeKey,
      },
    });
  } catch (err) {
    // A parallel run already logged this dedupeKey.
    if (!(err instanceof Error && err.message.includes("Unique constraint"))) console.error(err);
  }
  return status === "SENT";
}

/** Customer chats for a booking: who booked it + the client's linked Telegram. */
function clientChats(a: { bookedByTelegramId: string | null; client: { telegramId: string | null } }) {
  return [...new Set([a.bookedByTelegramId, a.client.telegramId].filter((x): x is string => Boolean(x)))];
}

/** Returns how many messages Telegram actually accepted. */
async function toClient(a: AppointmentFull, type: string, text: string, dedupePrefix?: string) {
  const chats = clientChats(a);
  if (!chats.length) {
    await deliver({ type, recipient: "client", chatId: null, text, appointmentId: a.id, dedupeKey: dedupePrefix && `${dedupePrefix}:none` });
    return 0;
  }
  let sent = 0;
  for (const chatId of chats) {
    if (await deliver({ type, recipient: "client", chatId, text, appointmentId: a.id, dedupeKey: dedupePrefix && `${dedupePrefix}:${chatId}` })) sent++;
  }
  return sent;
}

function adminPanelButton(path: string) {
  return publicHttps() ? [[{ text: "🖥 Admin panelda ochish", url: `${appUrl()}${path}` }]] : [];
}

function appointmentButtons(a: AppointmentFull): InlineKeyboard {
  const actions =
    a.status === "NEW"
      ? [[
          { text: "✅ Tasdiqlash", callback_data: `a:c:${a.id}` },
          { text: "❌ Bekor qilish", callback_data: `a:x:${a.id}` },
        ]]
      : [];
  return { inline_keyboard: [...actions, ...adminPanelButton(`/admin/appointments?id=${a.id}`)] };
}

async function toAdmin(type: string, text: string, ids: { appointmentId?: string; consultationId?: string }, replyMarkup?: InlineKeyboard) {
  const settings = await getSettings();
  await deliver({ type, recipient: "admin", chatId: settings.adminChatId, text, replyMarkup, ...ids });
}

async function loadAppointment(id: string) {
  return prisma.appointment.findUnique({ where: { id }, include: appointmentInclude });
}

// ── Appointment events ──────────────────────────────────────────────

export async function notifyAppointmentCreated(id: string) {
  const a = await loadAppointment(id);
  if (!a) return;
  await toClient(a, "APPOINTMENT_CREATED", clientMessages.created(a));
  if (a.source !== "ADMIN") {
    await toAdmin("ADMIN_NEW_APPOINTMENT", adminMessages.newAppointment(a), { appointmentId: a.id }, appointmentButtons(a));
  }
}

export async function notifyAppointmentConfirmed(id: string) {
  const a = await loadAppointment(id);
  if (a) await toClient(a, "APPOINTMENT_CONFIRMED", clientMessages.confirmed(a));
}

export async function notifyAppointmentCancelled(id: string) {
  const a = await loadAppointment(id);
  if (!a) return;
  const settings = await getSettings();
  await toClient(a, "APPOINTMENT_CANCELLED", clientMessages.cancelled(a, settings.phone));
  if (a.cancelledBy === "CLIENT") {
    await toAdmin("ADMIN_CLIENT_CANCELLED", adminMessages.clientCancelled(a), { appointmentId: a.id }, {
      inline_keyboard: adminPanelButton(`/admin/appointments?id=${a.id}`),
    });
  }
}

export async function notifyAppointmentRescheduled(id: string, by: "client" | "admin") {
  const a = await loadAppointment(id);
  if (!a) return;
  await toClient(a, "APPOINTMENT_RESCHEDULED", clientMessages.rescheduled(a));
  if (by === "client") {
    await toAdmin("ADMIN_CLIENT_RESCHEDULED", adminMessages.clientRescheduled(a), { appointmentId: a.id }, appointmentButtons(a));
  }
}

// ── Consultation events ─────────────────────────────────────────────

export async function notifyConsultationCreated(id: string) {
  const c = await prisma.consultation.findUnique({ where: { id }, include: { client: true } });
  if (!c) return;
  const text = clientMessages.consultationReceived(c, c.client);
  const chats = [...new Set([c.bookedByTelegramId, c.client?.telegramId].filter((x): x is string => Boolean(x)))];
  if (!chats.length) await deliver({ type: "CONSULTATION_CREATED", recipient: "client", chatId: null, text, consultationId: c.id });
  for (const chatId of chats) await deliver({ type: "CONSULTATION_CREATED", recipient: "client", chatId, text, consultationId: c.id });

  await toAdmin("ADMIN_NEW_CONSULTATION", adminMessages.newConsultation(c), { consultationId: c.id }, {
    inline_keyboard: [
      [
        { text: "✅ Tasdiqlash", callback_data: `k:c:${c.id}` },
        { text: "❌ Bekor qilish", callback_data: `k:x:${c.id}` },
      ],
      ...adminPanelButton(`/admin/consultations?id=${c.id}`),
    ],
  });
}

export async function notifyConsultationStatus(id: string) {
  const c = await prisma.consultation.findUnique({ where: { id }, include: { client: true } });
  if (!c || !["CONFIRMED", "CANCELLED"].includes(c.status)) return;
  // A converted consultation is announced through its appointment.
  if (c.status === "CONFIRMED" && c.appointmentId) return;
  const text = clientMessages.consultationStatus(c, c.client);
  const chats = [...new Set([c.bookedByTelegramId, c.client?.telegramId].filter((x): x is string => Boolean(x)))];
  for (const chatId of chats) await deliver({ type: `CONSULTATION_${c.status}`, recipient: "client", chatId, text, consultationId: c.id });
}

// ── Reminders (called by /api/cron/reminders) ───────────────────────

/**
 * Sends the closest due reminder (e.g. 24h or 2h before) for each confirmed
 * appointment. Each reminder is sent once (dedupeKey). Appointments booked or
 * confirmed inside the reminder window are skipped — the customer just heard from us.
 */
export async function sendDueReminders(now = new Date()) {
  const settings = await getSettings();
  const thresholds = [...new Set(settings.reminderHours.filter((h) => h > 0))].sort((a, b) => b - a);
  if (!thresholds.length) return { checked: 0, due: 0, sent: 0 };

  const HOUR = 60 * 60 * 1000;
  const appointments = await prisma.appointment.findMany({
    where: { status: "CONFIRMED", startsAt: { gt: now, lte: new Date(now.getTime() + thresholds[0] * HOUR) } },
    include: appointmentInclude,
  });

  let due = 0;
  let sent = 0;
  for (const a of appointments) {
    const left = a.startsAt.getTime() - now.getTime();
    const passed = thresholds.filter((h) => left <= h * HOUR);
    if (!passed.length) continue;
    const hours = Math.min(...passed);
    const prefix = `reminder:${hours}:${a.id}`;
    if (await prisma.notification.findFirst({ where: { dedupeKey: { startsWith: prefix } }, select: { id: true } })) continue;

    const lastContact = Math.max(a.createdAt.getTime(), a.confirmedAt?.getTime() ?? 0);
    if (lastContact > a.startsAt.getTime() - hours * HOUR) {
      await deliver({
        type: "REMINDER",
        recipient: "client",
        chatId: null,
        text: "Skipped: booked or confirmed inside the reminder window",
        appointmentId: a.id,
        dedupeKey: `${prefix}:skip`,
      });
      continue;
    }
    due++;
    sent += await toClient(a, "REMINDER", clientMessages.reminder(a, settings.address), prefix);
  }
  return { checked: appointments.length, due, sent };
}

export async function sendAdminTestMessage() {
  const settings = await getSettings();
  if (!botToken()) throw new Error("TELEGRAM_BOT_TOKEN sozlanmagan");
  if (!settings.adminChatId) throw new Error("Admin chat ID kiritilmagan");
  await sendMessage(settings.adminChatId, `✅ <b>${settings.clinicName}</b>: admin bildirishnomalari ishlayapti.`);
}
