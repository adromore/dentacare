import { BotError, GrammyError, webhookCallback } from "grammy";
import { getBot } from "@/server/telegram/bot";

// Telegram → POST /api/telegram/webhook (registered by `npm run bot:setup` or Admin → Sozlamalar).
export async function POST(req: Request) {
  const bot = getBot();
  if (!bot) return Response.json({ error: "Bot is not configured" }, { status: 503 });
  const handle = webhookCallback(bot, "std/http", {
    secretToken: process.env.TELEGRAM_WEBHOOK_SECRET || undefined,
    onTimeout: "return",
  });
  try {
    return await handle(req);
  } catch (err) {
    // Answer 200 anyway: a non-2xx makes Telegram redeliver the same update over and over
    // (e.g. when the user blocked the bot). Log a short message only — the full BotError
    // carries the context object, which includes the bot token.
    const inner = err instanceof BotError ? err.error : err;
    const message = inner instanceof GrammyError ? `${inner.method}: ${inner.description}` : inner instanceof Error ? inner.message : String(inner);
    console.error("Telegram update failed:", message);
    return new Response("ok");
  }
}
