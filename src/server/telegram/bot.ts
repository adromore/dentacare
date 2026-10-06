// Telegram bot (webhook mode). Menu items that are real screens open the Mini App;
// the bot itself only answers short questions and handles deep links + admin buttons.
import { Bot, InlineKeyboard, Keyboard, type Context } from "grammy";
import { prisma } from "../db";
import { getSettings } from "../settings";
import { appointmentInclude, setAppointmentStatus } from "../booking";
import { setConsultationStatus } from "../consultations";
import { notifyAppointmentCancelled, notifyAppointmentConfirmed, notifyConsultationStatus } from "../notify";
import { adminMessages } from "./messages";
import { appUrl, botToken, miniAppUrl, publicHttps } from "./api";
import { tr } from "@/lib/localized";
import { formatPhone, normalizePhone } from "@/lib/phone";
import { formatDateDots, formatTime, toDateKey } from "@/lib/time";
import { escapeHtml, formatNumber } from "@/lib/utils";
import { LOCALES, isLocale, type Locale } from "@/i18n/dictionaries";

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
  en: {
    menu: {
      consult: "🦷 Free consultation",
      book: "📅 Book a visit",
      doctors: "👨‍⚕️ Doctors",
      services: "🩺 Services",
      my: "📋 My visits",
      contact: "☎️ Contact",
    },
    open: (name: string) => `Open ${name}`,
    welcome: (name: string, clinic: string) =>
      `Hello, <b>${name}</b>! 👋\n\nWelcome to <b>${clinic}</b> dental clinic.\n\nHere you can:\n• book a free consultation,\n• choose a doctor and a convenient time,\n• see your visits.\n\nChoose from the menu 👇`,
    consult: "🦷 <b>Free consultation</b>\n\nA doctor's check-up and treatment plan — free of charge. Leave your name, phone and a convenient time — our administrator will contact you.",
    consultBtn: "Book a consultation",
    book: "📅 <b>Book an appointment</b>\n\nService → doctor → date and time. Takes 1 minute.",
    bookBtn: "Book now",
    doctors: "👨‍⚕️ <b>Our doctors</b>",
    doctorsBtn: "Choose a doctor",
    services: "🩺 <b>Services and prices</b>",
    servicesBtn: "All services",
    free: "free",
    from: (p: string) => `from ${p}`,
    years: (n: number) => `${n} ${n === 1 ? "year" : "years"} of experience`,
    myTitle: "📋 <b>Your upcoming visits</b>",
    myEmpty: "You have no upcoming visits.",
    myBtn: "Manage my visits",
    contact: (c: { phone: string; address: string; hours: string }) =>
      `☎️ <b>Contact</b>\n\n📞 ${c.phone}\n📍 ${c.address}\n🕘 ${c.hours}`,
    mapBtn: "🗺 Open in maps",
    loginOk: "✅ Website login confirmed. Go back to your browser — the page will update automatically.\n\nIf you did not request this, simply ignore this message.",
    linkOk: "✅ Your visit is now linked to Telegram. Confirmations and reminders will arrive here.",
    expired: "⌛️ The link has expired or was already used. Please try again on the website.",
    phoneOk: "✅ Your number is verified.",
    status: { NEW: "pending", CONFIRMED: "confirmed" } as Record<string, string>,
  },
} satisfies Record<Locale, unknown>;

const LANG_BUTTONS: Record<Locale, string> = { uz: "🇺🇿 Oʻzbekcha", ru: "🇷🇺 Русский", en: "🇬🇧 English" };
const LANG_PROMPT = "🌐 Tilni tanlang · Выберите язык · Choose language";

/**
 * Bot language: the user's saved choice (/lang), else their clinic profile, else Uzbek.
 * The Telegram app language is deliberately ignored — conversations start in Uzbek.
 */
async function localeFor(ctx: Context): Promise<Locale> {
  const id = ctx.from ? String(ctx.from.id) : null;
  if (!id) return "uz";
  const pref = await prisma.telegramUser.findUnique({ where: { id }, select: { locale: true } });
  if (pref && isLocale(pref.locale)) return pref.locale;
  const client = await prisma.client.findUnique({ where: { telegramId: id }, select: { locale: true } });
  return client && isLocale(client.locale) ? client.locale : "uz";
}

function languageKeyboard() {
  const kb = new InlineKeyboard();
  LOCALES.forEach((l) => kb.text(LANG_BUTTONS[l], `lang:${l}`));
  return kb;
}

const fullName = (ctx: Context) => [ctx.from?.first_name, ctx.from?.last_name].filter(Boolean).join(" ");

const ADMIN_BUTTON = "🛠 Admin panel";

function mainKeyboard(l: Locale, admin = false) {
  const m = T[l].menu;
  const kb = new Keyboard().text(m.consult).text(m.book).row().text(m.doctors).text(m.services).row().text(m.my).text(m.contact);
  if (admin) kb.row().text(ADMIN_BUTTON);
  return kb.resized().persistent();
}

async function isAdmin(ctx: Context) {
  if (!ctx.from) return false;
  return Boolean(await prisma.admin.findUnique({ where: { telegramId: String(ctx.from.id) }, select: { id: true } }));
}

/** Main menu; linked admins get an extra "Admin panel" row. */
async function keyboardFor(ctx: Context, l: Locale) {
  return mainKeyboard(l, ctx.chat?.type === "private" && (await isAdmin(ctx)));
}

/** Admin panel as a Mini App (private chats, HTTPS) or a plain link otherwise. */
function adminPanelButton(ctx: Context, label = "🛠 Admin panelni ochish") {
  const kb = new InlineKeyboard();
  return ctx.chat?.type === "private" && publicHttps() ? kb.webApp(label, `${appUrl()}/admin/tg`) : kb.url(label, `${appUrl()}/admin`);
}

const ADMIN_COMMANDS = [
  { command: "start", description: "Bosh menyu" },
  { command: "admin", description: "Admin panelni ochish" },
  { command: "lang", description: "Tilni oʻzgartirish" },
  { command: "chatid", description: "Shu chat ID raqami" },
];

/** Inline button that opens a Mini App screen (HTTPS only). */
function appButton(text: string, path: string) {
  return publicHttps() ? new InlineKeyboard().webApp(text, miniAppUrl(path)) : undefined;
}

const html = { parse_mode: "HTML" as const, link_preview_options: { is_disabled: true } };

function createBot() {
  const bot = new Bot(botToken());

  // Remember who talks to the bot (name, username) — Settings → Adminlar lets the owner promote them.
  bot.use(async (ctx, next) => {
    if (ctx.chat?.type === "private" && ctx.from && !ctx.from.is_bot) {
      const id = String(ctx.from.id);
      const data = { firstName: fullName(ctx) || null, username: ctx.from.username ?? null, lastSeenAt: new Date() };
      await prisma.telegramUser.upsert({ where: { id }, update: data, create: { id, ...data } }).catch(() => {});
    }
    await next();
  });

  // ── /start (+ deep links) ─────────────────────────────
  bot.command("start", async (ctx) => {
    const l = await localeFor(ctx);
    const payload = ctx.match?.trim() ?? "";
    const tgId = String(ctx.from!.id);

    if (payload.startsWith("admin_")) {
      const row = await prisma.authToken.findUnique({ where: { token: payload.slice(6) } });
      if (!row || row.kind !== "ADMIN_LINK" || !row.adminId || row.usedAt || row.expiresAt < new Date()) {
        await ctx.reply(T[l].expired, { reply_markup: await keyboardFor(ctx, l) });
        return;
      }
      // One Telegram account per admin: free it from any other admin first.
      await prisma.$transaction([
        prisma.admin.updateMany({ where: { telegramId: tgId, NOT: { id: row.adminId } }, data: { telegramId: null } }),
        prisma.admin.update({ where: { id: row.adminId }, data: { telegramId: tgId } }),
        prisma.authToken.update({ where: { id: row.id }, data: { usedAt: new Date(), telegramId: tgId } }),
      ]);
      await ctx.api.setMyCommands(ADMIN_COMMANDS, { scope: { type: "chat", chat_id: ctx.from!.id } }).catch(() => {});
      await ctx.reply("✅ Admin panel Telegram akkauntingizga ulandi. Endi panel shu yerda, parolsiz ochiladi.", {
        reply_markup: await keyboardFor(ctx, l),
      });
      await ctx.reply("👇", { reply_markup: adminPanelButton(ctx) });
      return;
    }

    if (payload.startsWith("login_") || payload.startsWith("link_")) {
      const kind = payload.startsWith("login_") ? "LOGIN" : "LINK";
      const token = payload.slice(kind === "LOGIN" ? 6 : 5);
      const row = await prisma.authToken.findUnique({ where: { token } });
      if (!row || row.kind !== kind || row.usedAt || row.expiresAt < new Date() || (kind === "LOGIN" && row.telegramId)) {
        await ctx.reply(T[l].expired, { reply_markup: await keyboardFor(ctx, l) });
        return;
      }
      if (kind === "LOGIN") {
        await prisma.authToken.update({ where: { id: row.id }, data: { telegramId: tgId, telegramName: fullName(ctx) } });
        await ctx.reply(T[l].loginOk, { reply_markup: await keyboardFor(ctx, l) });
      } else {
        await prisma.$transaction([
          prisma.appointment.updateMany({ where: { id: { in: row.appointmentIds }, bookedByTelegramId: null }, data: { bookedByTelegramId: tgId } }),
          prisma.consultation.updateMany({ where: { id: { in: row.consultationIds }, bookedByTelegramId: null }, data: { bookedByTelegramId: tgId } }),
          prisma.authToken.update({ where: { id: row.id }, data: { usedAt: new Date(), telegramId: tgId } }),
        ]);
        await ctx.reply(T[l].linkOk, { reply_markup: await keyboardFor(ctx, l) });
      }
      return;
    }

    const settings = await getSettings();
    await ctx.reply(T[l].welcome(escapeHtml(ctx.from?.first_name ?? ""), escapeHtml(settings.clinicName)), {
      ...html,
      reply_markup: await keyboardFor(ctx, l),
    });
    // Second message: open the Mini App + switch language.
    const keyboard = languageKeyboard();
    if (publicHttps()) keyboard.row().webApp(T[l].open(settings.clinicName), miniAppUrl());
    await ctx.reply(LANG_PROMPT, { reply_markup: keyboard });
  });

  bot.command("lang", (ctx) => ctx.reply(LANG_PROMPT, { reply_markup: languageKeyboard() }));

  const openAdmin = async (ctx: Context) => {
    if (await isAdmin(ctx)) {
      await ctx.reply("🛠 <b>Admin panel</b>\n\nQabullar, konsultatsiyalar, jadval va sozlamalar.", { ...html, reply_markup: adminPanelButton(ctx) });
      return;
    }
    // Access is decided by Telegram user id only — tell them their id so an admin can add it.
    await ctx.reply(
      `⛔️ <b>Admin panelga ruxsat yoʻq</b>\n\nSizning Telegram ID: <code>${ctx.from?.id}</code>\n\nKlinika administratori bu ID'ni Admin panel → Sozlamalar → <b>Adminlar</b> boʻlimiga qoʻshsa, panel shu yerda parolsiz ochiladi.`,
      html,
    );
  };
  bot.command("admin", openAdmin);
  bot.hears(ADMIN_BUTTON, openAdmin);
  bot.command("id", (ctx) => ctx.reply(`Sizning Telegram ID: <code>${ctx.from?.id}</code>`, html));

  bot.callbackQuery(/^lang:(uz|ru|en)$/, async (ctx) => {
    const l = ctx.match[1] as Locale;
    const id = String(ctx.from.id);
    await prisma.telegramUser.upsert({ where: { id }, update: { locale: l }, create: { id, locale: l } });
    await prisma.client.updateMany({ where: { telegramId: id }, data: { locale: l } });
    await ctx.answerCallbackQuery({ text: LANG_BUTTONS[l] });
    const settings = await getSettings();
    await ctx.reply(T[l].welcome(escapeHtml(ctx.from.first_name ?? ""), escapeHtml(settings.clinicName)), {
      ...html,
      reply_markup: await keyboardFor(ctx, l),
    });
  });

  bot.command("chatid", (ctx) =>
    ctx.reply(`Chat ID: <code>${ctx.chat.id}</code>\n\nAdmin panel → Sozlamalar → “Admin chat ID” ga kiriting.`, html),
  );

  // ── Menu ──────────────────────────────────────────────
  // Menu buttons exist in every language; reply in the language of the pressed button.
  const on = (key: keyof (typeof T)["uz"]["menu"], handler: (ctx: Context, l: Locale) => Promise<unknown>) =>
    bot.hears(
      LOCALES.map((l) => T[l].menu[key]),
      (ctx) => handler(ctx, LOCALES.find((l) => T[l].menu[key] === ctx.message?.text) ?? "uz"),
    );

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
    const l = await localeFor(ctx);
    await ctx.reply(T[l].phoneOk, { reply_markup: await keyboardFor(ctx, l) });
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

  bot.on("message", async (ctx) => {
    if (ctx.chat.type !== "private") return;
    const l = await localeFor(ctx);
    const hint: Record<Locale, string> = { uz: "Menyudan tanlang 👇", ru: "Выберите пункт меню 👇", en: "Choose from the menu 👇" };
    return ctx.reply(hint[l], { reply_markup: await keyboardFor(ctx, l) });
  });

  // Log the inner error only: BotError also carries ctx (which includes the bot token).
  bot.catch((err) => console.error("Telegram bot error:", err.error instanceof Error ? err.error.message : err.error));
  return bot;
}

let instance: Bot | null = null;

export function getBot() {
  if (!botToken()) return null;
  instance ??= createBot();
  return instance;
}

/** Called after a Telegram user gets admin access: refresh their menu and commands. */
export async function announceAdminLinked(telegramId: string) {
  const bot = getBot();
  if (!bot) return;
  const chatId = Number(telegramId);
  await bot.api.setMyCommands(ADMIN_COMMANDS, { scope: { type: "chat", chat_id: chatId } }).catch(() => {});
  const pref = await prisma.telegramUser.findUnique({ where: { id: telegramId }, select: { locale: true } });
  const l: Locale = pref && isLocale(pref.locale) ? pref.locale : "uz";
  await bot.api
    .sendMessage(chatId, "✅ Sizga admin panelga ruxsat berildi. Menyudagi “🛠 Admin panel” tugmasi uni shu yerda, parolsiz ochadi.", {
      reply_markup: mainKeyboard(l, true),
    })
    .catch(() => {});
}

/** Called after admin access is removed: back to the customer menu. */
export async function announceAdminRemoved(telegramId: string) {
  const bot = getBot();
  if (!bot) return;
  const chatId = Number(telegramId);
  await bot.api.deleteMyCommands({ scope: { type: "chat", chat_id: chatId } }).catch(() => {});
  const pref = await prisma.telegramUser.findUnique({ where: { id: telegramId }, select: { locale: true } });
  const l: Locale = pref && isLocale(pref.locale) ? pref.locale : "uz";
  await bot.api.sendMessage(chatId, "Admin panelga ruxsatingiz olib tashlandi.", { reply_markup: mainKeyboard(l) }).catch(() => {});
}
