// Runs a command against the production environment stored in .env.vercel
// (pulled with `vercel env pull .env.vercel --environment production`).
//   node scripts/with-prod-env.mjs npx prisma migrate deploy
//   node scripts/with-prod-env.mjs npx tsx prisma/seed.ts
//   node scripts/with-prod-env.mjs npm run bot:setup
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import dotenv from "dotenv";

const file = ".env.vercel";
let prod;
try {
  prod = dotenv.parse(readFileSync(file));
} catch {
  console.error(`✖ ${file} topilmadi. Avval: vercel env pull ${file} --environment production`);
  process.exit(1);
}

// Neon: pooled DATABASE_URL for the app, unpooled for migrations.
// Set explicitly so values from the local .env can never leak in.
prod.DIRECT_URL = prod.DIRECT_URL || prod.DATABASE_URL_UNPOOLED || prod.DATABASE_URL;
if (!prod.DATABASE_URL) {
  console.error("✖ DATABASE_URL yoʻq");
  process.exit(1);
}

const [cmd, ...args] = process.argv.slice(2);
if (!cmd) {
  console.error("Usage: node scripts/with-prod-env.mjs <command> [...args]");
  process.exit(1);
}
const host = new URL(prod.DATABASE_URL).hostname;
console.log(`→ production env (${host}): ${[cmd, ...args].join(" ")}`);
const res = spawnSync(cmd, args, { stdio: "inherit", env: { ...process.env, ...prod }, shell: process.platform === "win32" });
process.exit(res.status ?? 1);
