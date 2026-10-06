// Bot integration tests without a real Telegram token: outgoing API calls are
// intercepted, incoming updates are fed straight into the handlers.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Bot } from "grammy";
import { prisma } from "@/server/db";
import { createAppointment } from "@/server/booking";
import { getAvailableDates, getDaySlots } from "@/server/availability";
import { addDays, todayKey } from "@/lib/time";

process.env.TELEGRAM_BOT_TOKEN = "123456:TEST";
process.env.TELEGRAM_BOT_USERNAME = "DentaCareTestBot";

const ADMIN_CHAT = "-100777";
const USER = { id: 555000111, is_bot: false, first_name: "Test", last_name: "User", language_code: "uz" };
const PHONE = "+998900000099";
let bot: Bot;
let calls: { method: string; payload: Record<string, unknown> }[] = [];
let updateId = 1;
let previousAdminChat: string | null = null;

const message = (text: string, chatId = USER.id, chatType: "private" | "supergroup" = "private") => ({
  update_id: updateId++,
  message: {
    message_id: updateId,
    date: Math.floor(Date.now() / 1000),
    chat: chatType === "private" ? { id: chatId, type: "private" as const, first_name: USER.first_name } : { id: chatId, type: "supergroup" as const, title: "Admins" },
    from: USER,
    text,
    ...(text.startsWith("/") ? { entities: [{ type: "bot_command" as const, offset: 0, length: text.split(" ")[0].length }] } : {}),
  },
});

const callback = (data: string, chatId: number) => ({
  update_id: updateId++,
  callback_query: {
    id: String(updateId),
    from: USER,
    chat_instance: "x",
    data,
    message: { message_id: 10, date: Math.floor(Date.now() / 1000), chat: { id: chatId, type: "supergroup" as const, title: "Admins" }, text: "🆕 Yangi qabul" },
  },
});

async function cleanup() {
  await prisma.appointment.deleteMany({ where: { patientPhone: PHONE } });
  await prisma.client.deleteMany({ where: { phone: PHONE } });
  await prisma.authToken.deleteMany({ where: { token: { startsWith: "test-" } } });
  await prisma.telegramUser.deleteMany({ where: { id: String(USER.id) } });
  await prisma.admin.updateMany({ where: { telegramId: String(USER.id) }, data: { telegramId: null } });
}

beforeAll(async () => {
  await cleanup();
  const settings = await prisma.settings.findUniqueOrThrow({ where: { id: 1 } });
  previousAdminChat = settings.adminChatId;
  await prisma.settings.update({ where: { id: 1 }, data: { adminChatId: ADMIN_CHAT } });

  const { getBot } = await import("@/server/telegram/bot");
  bot = getBot()!;
  bot.api.config.use(async (_prev, method, payload) => {
    calls.push({ method, payload: payload as Record<string, unknown> });
    const result = method === "getMe" ? { id: 1, is_bot: true, first_name: "Bot", username: "DentaCareTestBot", can_join_groups: true, can_read_all_group_messages: false, supports_inline_queries: false } : true;
    return { ok: true, result } as never;
  });
  await bot.init();
});

afterAll(async () => {
  await cleanup();
  await prisma.settings.update({ where: { id: 1 }, data: { adminChatId: previousAdminChat } });
  await prisma.$disconnect();
});

beforeEach(() => {
  calls = [];
});

async function newAppointment() {
  const service = await prisma.service.findUniqueOrThrow({ where: { slug: "konsultatsiya" } });
  const [dateKey] = await getAvailableDates({ serviceId: service.id, doctorId: null, fromKey: addDays(todayKey(), 3), toKey: addDays(todayKey(), 25) });
  const [slot] = await getDaySlots({ serviceId: service.id, doctorId: null, dateKey });
  return createAppointment({ serviceId: service.id, doctorId: null, dateKey, time: slot.time, name: "Bot Test", phone: PHONE, source: "WEB" });
}

describe("telegram bot", () => {
  it("replies to /start with the main menu", async () => {
    await bot.handleUpdate(message("/start"));
    const reply = calls.find((c) => c.method === "sendMessage");
    expect(String(reply?.payload.text)).toContain("xush kelibsiz");
    expect(JSON.stringify(reply?.payload.reply_markup)).toContain("Bepul konsultatsiya");
  });

  it("confirms a web login token", async () => {
    await prisma.authToken.create({ data: { token: "test-login", kind: "LOGIN", expiresAt: new Date(Date.now() + 60_000) } });
    await bot.handleUpdate(message("/start login_test-login"));
    const row = await prisma.authToken.findUniqueOrThrow({ where: { token: "test-login" } });
    expect(row.telegramId).toBe(String(USER.id));
    expect(row.telegramName).toBe("Test User");
  });

  it("rejects an expired login token", async () => {
    await prisma.authToken.create({ data: { token: "test-old", kind: "LOGIN", expiresAt: new Date(Date.now() - 1000) } });
    await bot.handleUpdate(message("/start login_test-old"));
    expect((await prisma.authToken.findUniqueOrThrow({ where: { token: "test-old" } })).telegramId).toBeNull();
    expect(String(calls.find((c) => c.method === "sendMessage")?.payload.text)).toContain("eskirgan");
  });

  it("links a web booking to the Telegram user, then lists it under “Mening qabullarim”", async () => {
    const appt = await newAppointment();
    await prisma.authToken.create({ data: { token: "test-link", kind: "LINK", appointmentIds: [appt.id], expiresAt: new Date(Date.now() + 60_000) } });
    await bot.handleUpdate(message("/start link_test-link"));
    expect((await prisma.appointment.findUniqueOrThrow({ where: { id: appt.id } })).bookedByTelegramId).toBe(String(USER.id));

    calls = [];
    await bot.handleUpdate(message("📋 Mening qabullarim"));
    expect(String(calls.find((c) => c.method === "sendMessage")?.payload.text)).toContain("Konsultatsiya");
  });

  it("confirms an appointment from the admin chat button", async () => {
    const appt = await newAppointment();
    await bot.handleUpdate(callback(`a:c:${appt.id}`, Number(ADMIN_CHAT)));
    expect((await prisma.appointment.findUniqueOrThrow({ where: { id: appt.id } })).status).toBe("CONFIRMED");
    expect(calls.some((c) => c.method === "editMessageText" && String(c.payload.text).includes("Tasdiqlandi"))).toBe(true);
  });

  it("ignores admin buttons pressed outside the admin chat", async () => {
    const appt = await newAppointment();
    await bot.handleUpdate(callback(`a:x:${appt.id}`, 42));
    expect((await prisma.appointment.findUniqueOrThrow({ where: { id: appt.id } })).status).toBe("NEW");
    expect(calls.find((c) => c.method === "answerCallbackQuery")?.payload.text).toBe("Ruxsat yoʻq");
  });

  it("starts in Uzbek and remembers a language chosen with /lang", async () => {
    await bot.handleUpdate(message("/start"));
    expect(String(calls.find((c) => c.method === "sendMessage")?.payload.text)).toContain("Assalomu alaykum");

    calls = [];
    await bot.handleUpdate(callback("lang:en", USER.id));
    expect((await prisma.telegramUser.findUniqueOrThrow({ where: { id: String(USER.id) } })).locale).toBe("en");
    expect(String(calls.find((c) => c.method === "sendMessage")?.payload.text)).toContain("Welcome to");

    calls = [];
    await bot.handleUpdate(message("/start"));
    const reply = calls.find((c) => c.method === "sendMessage");
    expect(String(reply?.payload.text)).toContain("Welcome to");
    expect(JSON.stringify(reply?.payload.reply_markup)).toContain("Free consultation");

    calls = [];
    await bot.handleUpdate(message("🩺 Services"));
    expect(String(calls.find((c) => c.method === "sendMessage")?.payload.text)).toContain("Teeth cleaning");
  });

  it("records who talks to the bot (for promoting admins in Settings)", async () => {
    await bot.handleUpdate(message("/id"));
    const row = await prisma.telegramUser.findUniqueOrThrow({ where: { id: String(USER.id) } });
    expect(row.firstName).toBe("Test User");
    expect(String(calls.find((c) => c.method === "sendMessage")?.payload.text)).toContain(String(USER.id));
  });

  it("opens the admin panel only for admin Telegram ids — no password form", async () => {
    await bot.handleUpdate(message("/admin"));
    const first = calls.find((c) => c.method === "sendMessage");
    expect(String(first?.payload.text)).toContain("ruxsat yoʻq");
    expect(String(first?.payload.text)).toContain(String(USER.id));
    expect(first?.payload.reply_markup).toBeUndefined();

    const admin = await prisma.admin.findFirstOrThrow();
    await prisma.authToken.create({ data: { token: "test-admin", kind: "ADMIN_LINK", adminId: admin.id, expiresAt: new Date(Date.now() + 60_000) } });
    calls = [];
    await bot.handleUpdate(message("/start admin_test-admin"));
    expect((await prisma.admin.findUniqueOrThrow({ where: { id: admin.id } })).telegramId).toBe(String(USER.id));
    expect(calls.some((c) => c.method === "setMyCommands")).toBe(true);
    expect(JSON.stringify(calls.find((c) => c.method === "sendMessage")?.payload.reply_markup)).toContain("Admin panel");

    calls = [];
    await bot.handleUpdate(message("🛠 Admin panel"));
    const reply = calls.find((c) => c.method === "sendMessage");
    expect(JSON.stringify(reply?.payload.reply_markup)).toContain("/admin");
  });

  it("answers /chatid in groups", async () => {
    await bot.handleUpdate(message("/chatid", -100999, "supergroup"));
    expect(String(calls.find((c) => c.method === "sendMessage")?.payload.text)).toContain("-100999");
  });
});
