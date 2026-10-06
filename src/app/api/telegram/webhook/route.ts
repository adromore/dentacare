import { webhookCallback } from "grammy";
import { getBot } from "@/server/telegram/bot";

// Telegram → POST /api/telegram/webhook (registered by `npm run bot:setup` or Admin → Sozlamalar).
export async function POST(req: Request) {
  const bot = getBot();
  if (!bot) return Response.json({ error: "Bot is not configured" }, { status: 503 });
  const handle = webhookCallback(bot, "std/http", {
    secretToken: process.env.TELEGRAM_WEBHOOK_SECRET || undefined,
    onTimeout: "return",
  });
  return handle(req);
}
