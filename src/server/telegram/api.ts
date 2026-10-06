// Minimal Telegram Bot API client (used for notifications; the webhook uses grammY).

export function botToken() {
  return process.env.TELEGRAM_BOT_TOKEN ?? "";
}

export function botUsername() {
  return (process.env.TELEGRAM_BOT_USERNAME ?? "").replace(/^@/, "");
}

export function botConfigured() {
  return Boolean(botToken() && botUsername());
}

export function appUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

/** Telegram only accepts HTTPS URLs for web_app and url buttons. */
export function publicHttps() {
  return appUrl().startsWith("https://");
}

export function miniAppUrl(path = "") {
  return `${appUrl()}/tg${path}`;
}

export function botDeepLink(payload: string) {
  return `https://t.me/${botUsername()}?start=${encodeURIComponent(payload)}`;
}

export type InlineButton =
  | { text: string; callback_data: string }
  | { text: string; url: string }
  | { text: string; web_app: { url: string } };

export type InlineKeyboard = { inline_keyboard: InlineButton[][] };

export async function tgApi<T = unknown>(method: string, payload: Record<string, unknown>): Promise<T> {
  const res = await fetch(`https://api.telegram.org/bot${botToken()}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as { ok: boolean; result: T; description?: string };
  if (!data.ok) throw new Error(data.description ?? `Telegram ${method} failed`);
  return data.result;
}

export function sendMessage(chatId: string, text: string, replyMarkup?: InlineKeyboard) {
  return tgApi("sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    link_preview_options: { is_disabled: true },
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });
}
