// Registers the Telegram webhook, Mini App menu button and commands.
// Usage: npm run bot:setup   (needs TELEGRAM_BOT_TOKEN and an HTTPS NEXT_PUBLIC_APP_URL)
import "dotenv/config";
import { setupBot } from "../src/server/telegram/setup";
import { prisma } from "../src/server/db";

setupBot()
  .then((log) => log.forEach((line) => console.log(line)))
  .catch((err) => {
    console.error("✖", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
