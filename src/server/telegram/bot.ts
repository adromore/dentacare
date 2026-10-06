// Telegram bot (webhook mode). Menu items that are real screens open the Mini App;
// the bot itself only answers short questions and handles deep links + admin buttons.
import { Bot, InlineKeyboard, Keyboard, type Context } from "grammy";
import { prisma } from "../db";
import { getSettings } from "../settings";
import { appointmentInclude, setAppointmentStatus } from "../booking";
import { setConsultationStatus } from "../consultations";
import { notifyAppointmentCancelled, notifyAppointmentConfirmed, notifyConsultationStatus } from "../notify";
import { adminMessages } from "./messages";
import { botToken, miniAppUrl, publicHttps } from "./api";
import { tr } from "@/lib/localized";
import { formatPhone, normalizePhone } from "@/lib/phone";
import { formatDateDots, formatTime, toDateKey } from "@/lib/time";
import { escapeHtml, formatNumber } from "@/lib/utils";
import type { Locale } from "@/i18n/dictionaries";

const T = {
  uz: {
    menu: {
      consult: "🦷 Bepul konsultatsiya",
      book: "📅 Qabulga yozilish",
      doctors: "👨‍⚕️ Shifokorlar",
      services: "🩺 Xizmatlar",
      my: "📋 Mening qabullarim",
      contact: "☎️ Bogʻlanish",
    },
    open: (name: string) => `${name}'ni ochish`,
    welcome: (name: string, clinic: string) =>
      `Assalomu alaykum, <b>${name}</b>! 👋\n\n<b>${clinic}</b> stomatologiya klinikasiga xush kelibsiz.\n\nBu yerda siz:\n• bepul konsultatsiyaga yozilishingiz,\n• shifokor va qulay vaqtni tanlab qabulga yozilishingiz,\n• qabullaringizni koʻrishingiz mumkin.\n\nQuyidagi menyudan tanlang 👇`,
    consult: "🦷 <b>Bepul konsultatsiya</b>\n\nShifokor koʻrigi va davolash rejasi — bepul. Ism, telefon va qulay vaqtni qoldiring — administrator bogʻlanadi.",
    consultBtn: "Konsultatsiyaga yozilish",
    book: "📅 <b>Qabulga yozilish</b>\n\nXizmat → shifokor → sana va vaqt. 1 daqiqa vaqt oladi.",
    bookBtn: "Qabulga yozilish",
    doctors: "👨‍⚕️ <b>Shifokorlarimiz</b>",
    doctorsBtn: "Shifokor tanlash",
    services: "🩺 <b>Xizmatlar va narxlar</b>",
    servicesBtn: "Barcha xizmatlar",
    free: "bepul",
    from: (p: string) => `${p} dan`,
    years: (n: number) => `${n} yil tajriba`,
    myTitle: "📋 <b>Faol qabullaringiz</b>",
    myEmpty: "Sizda faol qabullar yoʻq.",
    myBtn: "Qabullarimni boshqarish",
    contact: (c: { phone: string; address: string; hours: string }) =>
      `☎️ <b>Bogʻlanish</b>\n\n📞 ${c.phone}\n📍 ${c.address}\n🕘 ${c.hours}`,
    mapBtn: "🗺 Xaritada ochish",
    loginOk: "✅ Saytga kirish tasdiqlandi. Brauzerga qayting — sahifa avtomatik yangilanadi.\n\nAgar siz soʻramagan boʻlsangiz, bu xabarni eʼtiborsiz qoldiring.",
    linkOk: "✅ Qabulingiz Telegram'ga ulandi. Tasdiq va eslatmalar shu yerga keladi.",
    expired: "⌛️ Havola eskirgan yoki allaqachon ishlatilgan. Saytdan qaytadan urinib koʻring.",
    phoneOk: "✅ Raqamingiz tasdiqlandi.",
    status: { NEW: "kutilmoqda", CONFIRMED: "tasdiqlangan" } as Record<string, string>,
  },
  ru: {
    menu: {
      consult: "🦷 Бесплатная консультация",
      book: "📅 Записаться",
      doctors: "👨‍⚕️ Врачи",
      services: "🩺 Услуги",
      my: "📋 Мои записи",
      contact: "☎️ Контакты",
    },
    open: (name: string) => `Открыть ${name}`,
    welcome: (name: string, clinic: string) =>
      `Здравствуйте, <b>${name}</b>! 👋\n\nДобро пожаловать в стоматологию <b>${clinic}</b>.\n\nЗдесь вы можете:\n• записаться на бесплатную консультацию,\n• выбрать врача и удобное время,\n• посмотреть свои записи.\n\nВыберите в меню 👇`,
    consult: "🦷 <b>Бесплатная консультация</b>\n\nОсмотр врача и план лечения — бесплатно. Оставьте имя, телефон и удобное время — администратор свяжется с вами.",
    consultBtn: "Записаться на консультацию",
    book: "📅 <b>Запись на приём</b>\n\nУслуга → врач → дата и время. Займёт 1 минуту.",
    bookBtn: "Записаться",
    doctors: "👨‍⚕️ <b>Наши врачи</b>",
    doctorsBtn: "Выбрать врача",
    services: "🩺 <b>Услуги и цены</b>",
    servicesBtn: "Все услуги",
    free: "бесплатно",
    from: (p: string) => `от ${p}`,
    years: (n: number) => `стаж ${n} л.`,
    myTitle: "📋 <b>Ваши активные записи</b>",
    myEmpty: "У вас нет активных записей.",
    myBtn: "Управлять записями",
    contact: (c: { phone: string; address: string; hours: string }) =>
      `☎️ <b>Контакты</b>\n\n📞 ${c.phone}\n📍 ${c.address}\n🕘 ${c.hours}`,
    mapBtn: "🗺 Открыть на карте",
    loginOk: "✅ Вход на сайт подтверждён. Вернитесь в браузер — страница обновится автоматически.\n\nЕсли вы этого не запрашивали, просто проигнорируйте сообщение.",
    linkOk: "✅ Запись привязана к Telegram. Подтверждение и напоминания придут сюда.",
    expired: "⌛️ Ссылка устарела или уже использована. Попробуйте ещё раз на сайте.",
    phoneOk: "✅ Номер подтверждён.",
    status: { NEW: "ожидает", CONFIRMED: "подтверждена" } as Record<string, string>,
  },
};

const lang = (ctx: Context): Locale => (ctx.from?.language_code?.startsWith("ru") ? "ru" : "uz");
const fullName = (ctx: Context) => [ctx.from?.first_name, ctx.from?.last_name].filter(Boolean).join(" ");

function mainKeyboard(l: Locale) {
  const m = T[l].menu;
  return new Keyboard().text(m.consult).text(m.book).row().text(m.doctors).text(m.services).row().text(m.my).text(m.contact).resized().persistent();
}

/** Inline button that opens a Mini App screen (HTTPS only). */
function appButton(text: string, path: string) {
  return publicHttps() ? new InlineKeyboard().webApp(text, miniAppUrl(path)) : undefined;
}

const html = { parse_mode: "HTML" as const, link_preview_options: { is_disabled: true } };

function createBot() {
  const bot = new Bot(botToken());

  // ── /start (+ deep links) ─────────────────────────────
  bot.command("start", async (ctx) => {
    const l = lang(ctx);
    const payload = ctx.match?.trim() ?? "";
    const tgId = String(ctx.from!.id);

    if (payload.startsWith("login_") || payload.startsWith("link_")) {
      const kind = payload.startsWith("login_") ? "LOGIN" : "LINK";
      const token = payload.slice(kind === "LOGIN" ? 6 : 5);
      const row = await prisma.authToken.findUnique({ where: { token } });
      if (!row || row.kind !== kind || row.usedAt || row.expiresAt < new Date() || (kind === "LOGIN" && row.telegramId)) {
        await ctx.reply(T[l].expired, { reply_markup: mainKeyboard(l) });
        return;
      }
      if (kind === "LOGIN") {
        await prisma.authToken.update({ where: { id: row.id }, data: { telegramId: tgId, telegramName: fullName(ctx) } });
        await ctx.reply(T[l].loginOk, { reply_markup: mainKeyboard(l) });
      } else {
        await prisma.$transaction([
          prisma.appointment.updateMany({ where: { id: { in: row.appointmentIds }, bookedByTelegramId: null }, data: { bookedByTelegramId: tgId } }),
          prisma.consultation.updateMany({ where: { id: { in: row.consultationIds }, bookedByTelegramId: null }, data: { bookedByTelegramId: tgId } }),
          prisma.authToken.update({ where: { id: row.id }, data: { usedAt: new Date(), telegramId: tgId } }),
        ]);
        await ctx.reply(T[l].linkOk, { reply_markup: mainKeyboard(l) });
      }
      return;
    }

    const settings = await getSettings();
    await ctx.reply(T[l].welcome(escapeHtml(ctx.from?.first_name ?? ""), escapeHtml(settings.clinicName)), {
      ...html,
      reply_markup: mainKeyboard(l),
    });
    const open = appButton(T[l].open(settings.clinicName), "");
    if (open) await ctx.reply("👇", { reply_markup: open });
  });

  bot.command("chatid", (ctx) =>
    ctx.reply(`Chat ID: <code>${ctx.chat.id}</code>\n\nAdmin panel → Sozlamalar → “Admin chat ID” ga kiriting.`, html),
  );

  // ── Menu ──────────────────────────────────────────────
  const on = (key: keyof (typeof T)["uz"]["menu"], handler: (ctx: Context, l: Locale) => Promise<unknown>) =>
    bot.hears([T.uz.menu[key], T.ru.menu[key]], (ctx) => handler(ctx, T.ru.menu[key] === ctx.message?.text ? "ru" : "uz"));

  on("consult", (ctx, l) => ctx.reply(T[l].consult, { ...html, reply_markup: appButton(T[l].consultBtn, "/consultation") }));
  on("book", (ctx, l) => ctx.reply(T[l].book, { ...html, reply_markup: appButton(T[l].bookBtn, "/booking") }));

  on("doctors", async (ctx, l) => {
    const doctors = await prisma.doctor.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } });
    const lines = doctors.map((d) => `• <b>${escapeHtml(d.name)}</b> — ${escapeHtml(tr(d.specialty, l))}\n   ⭐ ${d.rating.toFixed(1)} · ${T[l].years(d.experienceYears)}`);
    await ctx.reply([T[l].doctors, "", ...lines].join("\n"), { ...html, reply_markup: appButton(T[l].doctorsBtn, "/doctors") });
  });

  on("services", async (ctx, l) => {
    const services = await prisma.service.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } });
    const price = (s: (typeof services)[number]) =>
      s.priceType === "FREE" || !s.price ? T[l].free : s.priceType === "FROM" ? T[l].from(`${formatNumber(s.price)} UZS`) : `${formatNumber(s.price)} UZS`;
    const lines = services.map((s) => `• ${escapeHtml(tr(s.name, l))} — <b>${price(s)}</b>`);
    await ctx.reply([T[l].services, "", ...lines].join("\n"), { ...html, reply_markup: appButton(T[l].servicesBtn, "/services") });
  });

  on("my", async (ctx, l) => {
    const tgId = String(ctx.from!.id);
    const rows = await prisma.appointment.findMany({
      where: {
        status: { in: ["NEW", "CONFIRMED"] },
        startsAt: { gte: new Date() },
        OR: [{ bookedByTelegramId: tgId }, { client: { telegramId: tgId } }],
      },
      include: appointmentInclude,
      orderBy: { startsAt: "asc" },
      take: 10,
    });
    const text = rows.length
      ? [
          T[l].myTitle,
          "",
          ...rows.map(
            (a) =>
              `📅 <b>${formatDateDots(toDateKey(a.startsAt))}, ${formatTime(a.startsAt)}</b>\n   ${escapeHtml(tr(a.service.name, l))} · ${escapeHtml(a.doctor.name)} · ${T[l].status[a.status]}`,
          ),
        ].join("\n")
      : T[l].myEmpty;
    await ctx.reply(text, { ...html, reply_markup: appButton(T[l].myBtn, "/my") });
  });

  on("contact", async (ctx, l) => {
    const s = await getSettings();
    const keyboard = s.mapUrl ? new InlineKeyboard().url(T[l].mapBtn, s.mapUrl) : undefined;
    await ctx.reply(
      T[l].contact({ phone: formatPhone(s.phone), address: escapeHtml(tr(s.address, l)), hours: escapeHtml(tr(s.workingHours, l)) }),
      { ...html, reply_markup: keyboard },
    );
  });

  // ── Contact shared from the Mini App (requestContact) → verified phone ──
  bot.on("message:contact", async (ctx) => {
    const contact = ctx.message.contact;
    if (contact.user_id !== ctx.from.id) return;
    const phone = normalizePhone(contact.phone_number);
    if (!phone) return;
    const tgId = String(ctx.from.id);
    const [byPhone, byTelegram] = await Promise.all([
      prisma.client.findUnique({ where: { phone } }),
      prisma.client.findUnique({ where: { telegramId: tgId } }),
    ]);
    if (byPhone && !byPhone.telegramId && !byTelegram) {
      await prisma.client.update({ where: { id: byPhone.id }, data: { telegramId: tgId, telegramUsername: ctx.from.username ?? byPhone.telegramUsername } });
    }
    await ctx.reply(T[lang(ctx)].phoneOk, { reply_markup: mainKeyboard(lang(ctx)) });
  });

  // ── Admin chat buttons: a:c:<id> / a:x:<id> / k:c:<id> / k:x:<id> ──
  bot.callbackQuery(/^(a|k):(c|x):(.+)$/, async (ctx) => {
    const settings = await getSettings();
    if (!settings.adminChatId || String(ctx.chat?.id) !== settings.adminChatId) {
      await ctx.answerCallbackQuery({ text: "Ruxsat yoʻq", show_alert: true });
      return;
    }
    const [, kind, action, id] = ctx.match;
    const status = action === "c" ? "CONFIRMED" : "CANCELLED";
    const by = [ctx.from.first_name, ctx.from.last_name].filter(Boolean).join(" ");
    try {
      if (kind === "a") {
        const current = await prisma.appointment.findUnique({ where: { id } });
        if (!current || !["NEW", "CONFIRMED"].includes(current.status) || current.status === status) {
          await ctx.answerCallbackQuery({ text: "Holat allaqachon oʻzgargan" });
        } else {
          await setAppointmentStatus(id, status);
          await (status === "CONFIRMED" ? notifyAppointmentConfirmed(id) : notifyAppointmentCancelled(id));
          await ctx.answerCallbackQuery({ text: status === "CONFIRMED" ? "Tasdiqlandi" : "Bekor qilindi" });
        }
      } else {
        await setConsultationStatus(id, status);
        await notifyConsultationStatus(id);
        await ctx.answerCallbackQuery({ text: status === "CONFIRMED" ? "Tasdiqlandi" : "Bekor qilindi" });
      }
      const original = ctx.callbackQuery.message && "text" in ctx.callbackQuery.message ? ctx.callbackQuery.message : null;
      if (original?.text) {
        // Keep the text (re-escaped) and stamp the decision; drop the action buttons.
        await ctx.editMessageText(escapeHtml(original.text) + adminMessages.statusStamp(status, by), { ...html, reply_markup: undefined });
      }
    } catch (err) {
      console.error(err);
      await ctx.answerCallbackQuery({ text: "Xatolik yuz berdi", show_alert: true });
    }
  });

  bot.on("message", (ctx) => {
    if (ctx.chat.type !== "private") return;
    const l = lang(ctx);
    return ctx.reply(l === "ru" ? "Выберите пункт меню 👇" : "Menyudan tanlang 👇", { reply_markup: mainKeyboard(l) });
  });

  bot.catch((err) => console.error("Telegram bot error:", err.error));
  return bot;
}

let instance: Bot | null = null;

export function getBot() {
  if (!botToken()) return null;
  instance ??= createBot();
  return instance;
}
