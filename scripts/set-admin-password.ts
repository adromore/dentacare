// Updates (or creates) the admin account from ADMIN_EMAIL / ADMIN_PASSWORD in .env
// without touching any other data. Usage: npm run admin:password
import "dotenv/config";
import { prisma } from "../src/server/db";
import { hashPassword } from "../src/server/auth/password";

async function main() {
  const email = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!email || password.length < 8) throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD (8+ characters) are required in .env");
  await prisma.admin.upsert({
    where: { email },
    update: { passwordHash: hashPassword(password) },
    create: { email, name: "Administrator", passwordHash: hashPassword(password) },
  });
  console.log(`✔ Admin password updated for ${email}`);
}

main()
  .catch((err) => {
    console.error("✖", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
