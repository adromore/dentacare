// Runs the Telegram bot locally in long-polling mode (no HTTPS / webhook needed).
// Usage: npm run bot:dev   (keep running next to `npm run dev`)
// Polling and a webhook cannot be active at the same time, so this removes the webhook;
// run `npm run bot:setup` again after deploying.
import "dotenv/config";
import { getBot } from "../src/server/telegram/bot";
import { setupBot } from "../src/server/telegram/setup";

async function main() {
  const bot = getBot();
  if (!bot) {
    console.error("✖ TELEGRAM_BOT_TOKEN .env faylida yoʻq");
    process.exit(1);
  }

  await bot.api.deleteWebhook();
  for (const line of await setupBot({ webhook: false }).catch((e: Error) => [`⚠️ ${e.message}`])) console.log(line);

  process.once("SIGINT", () => bot.stop());
  process.once("SIGTERM", () => bot.stop());

  await bot.start({
    allowed_updates: ["message", "callback_query"],
    onStart: (me) => console.log(`✔ @${me.username} polling rejimida ishlayapti (Ctrl+C — toʻxtatish)`),
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
