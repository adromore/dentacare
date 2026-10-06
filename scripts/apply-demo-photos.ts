// Replaces the built-in SVG illustrations of demo services with real photos.
// Images uploaded by the admin (non-SVG) are left untouched.
//   npx tsx scripts/apply-demo-photos.ts                         (local DB)
//   node scripts/with-prod-env.mjs npx tsx scripts/apply-demo-photos.ts   (production)
import "dotenv/config";
import { prisma } from "../src/server/db";
import { SERVICE_PHOTOS } from "../src/lib/photos";

async function main() {
  let updated = 0;
  for (const [slug, url] of Object.entries(SERVICE_PHOTOS)) {
    const res = await prisma.service.updateMany({
      where: { slug, OR: [{ imageUrl: null }, { imageUrl: { startsWith: "/illustrations/" } }] },
      data: { imageUrl: url },
    });
    updated += res.count;
  }
  console.log(`✔ ${updated} services now use real photos`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
