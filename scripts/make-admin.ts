// Gives a Telegram user admin access to the panel inside the bot.
//   npx tsx scripts/make-admin.ts <telegramId>            → link to the main (email) admin account
//   npx tsx scripts/make-admin.ts <telegramId> "Ism"      → separate Telegram-only admin
// Production: node scripts/with-prod-env.mjs npx tsx scripts/make-admin.ts <telegramId>
import "dotenv/config";
import { prisma } from "../src/server/db";
import { announceAdminLinked } from "../src/server/telegram/bot";

async function main() {
  const [telegramId, name] = process.argv.slice(2);
  if (!/^\d{5,15}$/.test(telegramId ?? "")) throw new Error("Usage: make-admin.ts <telegramId> [name]");

  let label: string;
  if (name) {
    const admin = await prisma.admin.upsert({
      where: { telegramId },
      update: { name },
      create: { name, telegramId },
    });
    label = `${admin.name} (Telegram-only admin)`;
  } else {
    const owner = await prisma.admin.findFirst({ where: { email: { not: null } }, orderBy: { createdAt: "asc" } });
    if (!owner) throw new Error("Main admin (with email) not found");
    await prisma.$transaction([
      prisma.admin.updateMany({ where: { telegramId, NOT: { id: owner.id } }, data: { telegramId: null } }),
      prisma.admin.update({ where: { id: owner.id }, data: { telegramId } }),
    ]);
    label = `${owner.name} <${owner.email}> (bosh admin)`;
  }
  // One-time admin link tokens are no longer needed for this account.
  await prisma.authToken.updateMany({ where: { kind: "ADMIN_LINK", usedAt: null }, data: { usedAt: new Date() } });
  await announceAdminLinked(telegramId);
  console.log(`✔ Telegram ${telegramId} → ${label}`);
}

main()
  .catch((err) => {
    console.error("✖", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
