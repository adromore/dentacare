import { AppError } from "../errors";
import { getSettings } from "../settings";
import { appUrl, botToken, miniAppUrl, publicHttps, tgApi } from "./api";

/**
 * Registers commands, the Mini App menu button and (unless `webhook: false`, used by
 * the local polling runner) the webhook. Safe to run repeatedly.
 */
export async function setupBot({ webhook = true }: { webhook?: boolean } = {}): Promise<string[]> {
  if (!botToken()) throw new AppError("VALIDATION", "TELEGRAM_BOT_TOKEN .env faylida yoʻq");
  const log: string[] = [];
  const me = await tgApi<{ username: string }>("getMe", {});
  log.push(`Bot: @${me.username}`);
  if (process.env.TELEGRAM_BOT_USERNAME && process.env.TELEGRAM_BOT_USERNAME.replace(/^@/, "") !== me.username) {
    log.push(`⚠️ TELEGRAM_BOT_USERNAME (${process.env.TELEGRAM_BOT_USERNAME}) haqiqiy username bilan mos emas: ${me.username}`);
  }

  const commands = {
    uz: [
      { command: "start", description: "Bosh menyu" },
      { command: "lang", description: "Tilni oʻzgartirish" },
      { command: "chatid", description: "Shu chat ID raqami (admin uchun)" },
      { command: "id", description: "Mening Telegram ID raqamim" },
    ],
    ru: [
      { command: "start", description: "Главное меню" },
      { command: "lang", description: "Сменить язык" },
      { command: "chatid", description: "ID этого чата (для админа)" },
      { command: "id", description: "Мой Telegram ID" },
    ],
    en: [
      { command: "start", description: "Main menu" },
      { command: "lang", description: "Change language" },
      { command: "chatid", description: "This chat ID (for admins)" },
      { command: "id", description: "My Telegram ID" },
    ],
  };
  // Default (any app language) = Uzbek; ru/en apps get translated command hints.
  await tgApi("setMyCommands", { commands: commands.uz });
  await tgApi("setMyCommands", { language_code: "ru", commands: commands.ru });
  await tgApi("setMyCommands", { language_code: "en", commands: commands.en });
  log.push("Buyruqlar ✓");

  if (!publicHttps()) {
    log.push(`ℹ️ NEXT_PUBLIC_APP_URL (${appUrl()}) HTTPS emas — Mini App tugmalari va webhook oʻrnatilmadi (cloudflared/ngrok yoki Vercel URL kerak).`);
    return log;
  }

  if (webhook) {
    await tgApi("setWebhook", {
      url: `${appUrl()}/api/telegram/webhook`,
      secret_token: process.env.TELEGRAM_WEBHOOK_SECRET || undefined,
      allowed_updates: ["message", "callback_query"],
    });
    log.push(`Webhook ✓ ${appUrl()}/api/telegram/webhook`);
  }

  const settings = await getSettings();
  await tgApi("setChatMenuButton", {
    menu_button: { type: "web_app", text: `${settings.clinicName}'ni ochish`, web_app: { url: miniAppUrl() } },
  });
  log.push("Mini App menyu tugmasi ✓");
  return log;
}

export async function getBotStatus() {
  if (!botToken()) return { configured: false as const };
  try {
    const [me, hook] = await Promise.all([
      tgApi<{ username: string }>("getMe", {}),
      tgApi<{ url: string; pending_update_count: number; last_error_message?: string }>("getWebhookInfo", {}),
    ]);
    return {
      configured: true as const,
      username: me.username,
      webhookUrl: hook.url,
      pending: hook.pending_update_count,
      lastError: hook.last_error_message ?? null,
    };
  } catch (err) {
    return { configured: true as const, error: err instanceof Error ? err.message : String(err) };
  }
}
