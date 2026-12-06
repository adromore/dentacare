# DentaCare — stomatologiya uchun Telegram Mini App + Web + Admin Panel

Kichik stomatologiya klinikasi uchun yagona tizim:

| Qism | Manzil | Kim uchun |
|---|---|---|
| **Responsive Web App** | `/` | Mijozlar (desktop, planshet, telefon) |
| **Telegram Mini App** | `/tg` | Mijozlar (Telegram ichida) |
| **Admin Panel** | `/admin` | Klinika administratori |
| **Telegram Bot** | `/api/telegram/webhook` | Menyu, eslatmalar, admin bildirishnomalari |

Barcha qismlar bitta backend va bitta PostgreSQL bazadan foydalanadi. Bir joyda yaratilgan qabul boshqa joylarda ham ko‘rinadi.
Qabul qilingan arxitektura qarorlari: [docs/SPEC.md](docs/SPEC.md).

**Tillar:** o‘zbek (standart), rus, ingliz.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · PostgreSQL · Prisma 7 · grammY · Vitest

---

## 1. Lokal ishga tushirish

Talab: **Node.js 20+**. Docker shart emas — lokal PostgreSQL npm paketi orqali ishga tushadi.

```bash
npm install
```

```bash
cp .env.example .env
```

`.env` da `SESSION_SECRET` ga uzun tasodifiy qator va `ADMIN_PASSWORD` ga kuchli parol yozing. Lokal ishlash uchun `DEV_TELEGRAM_AUTH="1"` qiling (soxta Telegram foydalanuvchisi faqat `localhost` so‘rovlarida qabul qilinadi).

```bash
npm run db:local
```

```bash
npm run db:deploy
```

```bash
npm run db:seed
```

```bash
npm run dev
```

So‘ng brauzerda oching:

- http://localhost:3000 — web sayt
- http://localhost:3000/tg — Mini App. Oddiy brauzerda demo foydalanuvchi bilan ochiladi (`DEV_TELEGRAM_AUTH=1`).
- http://localhost:3000/admin — admin panel. Login va parol `.env` dagi `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

> Lokal PostgreSQL `.local-db/` papkasida saqlanadi va fonda ishlaydi. To‘xtatish: `npm run db:local:stop`.

### Skriptlar

| Buyruq | Vazifasi |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build / ishga tushirish |
| `npm run db:local` / `db:local:stop` | Lokal PostgreSQL (Docker’siz) |
| `npm run db:migrate` | Schema o‘zgarganda yangi migratsiya yaratish (dev) |
| `npm run db:deploy` | Migratsiyalarni bazaga qo‘llash (prod/Supabase) |
| `npm run db:seed` | Demo ma’lumotlar (**klinika ma’lumotlarini o‘chirib qayta yozadi**) |
| `npm run db:studio` | Prisma Studio |
| `npm run bot:setup` | Telegram webhook, Mini App tugmasi va buyruqlarni o‘rnatish (production) |
| `npm run bot:dev` | Botni lokal **polling** rejimida ishga tushirish (webhook va HTTPS shart emas) |
| `npm run admin:telegram <id>` | Telegram ID’ni bosh admin hisobiga bog‘lash (production: `node scripts/with-prod-env.mjs npm run admin:telegram <id>`) |
| `npm run admin:password` | `.env` dagi `ADMIN_EMAIL`/`ADMIN_PASSWORD` bo‘yicha admin parolini yangilash |
| `npm test` | Testlar (slotlar, initData, parallel bron, bot) |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |

---

## 2. Telegram bot va Mini App

1. [@BotFather](https://t.me/BotFather) → `/newbot` → olingan token va username’ni `.env` ga yozing: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME` (@ belgisisiz).
2. Telegram Mini App faqat **HTTPS** da ochiladi. Shuning uchun `NEXT_PUBLIC_APP_URL` HTTPS bo‘lishi kerak:
   - production: Vercel domeni (masalan `https://dentacare.vercel.app`);
   - lokal test: `cloudflared tunnel --url http://localhost:3000` yoki `ngrok http 3000` bergan URL.
**Lokal sinov (tunnel + polling):**

```bash
cloudflared tunnel --url http://localhost:3000
```

Chiqqan `https://….trycloudflare.com` manzilini `.env` dagi `NEXT_PUBLIC_APP_URL` ga yozing, so‘ng:

```bash
npm run bot:dev
```

`bot:dev` webhook’ni o‘chiradi va bot o‘zi Telegram’dan yangilanishlarni oladi. Tunnel manzili har safar o‘zgaradi — yangi manzilni `.env` ga yozib, `bot:dev` ni qayta ishga tushiring.

**Production (webhook):**

3. Sozlashni ishga tushiring (yoki Admin → Sozlamalar → **“Webhook va menyuni sozlash”**):

```bash
npm run bot:setup
```

Bu buyruq webhook (`/api/telegram/webhook`, `TELEGRAM_WEBHOOK_SECRET` bilan), “DentaCare’ni ochish” menyu tugmasi va `/start`, `/chatid` buyruqlarini o‘rnatadi.

**Bot menyusi:** 🦷 Bepul konsultatsiya · 📅 Qabulga yozilish · 👨‍⚕️ Shifokorlar · 🩺 Xizmatlar · 📋 Mening qabullarim · ☎️ Bog‘lanish. Ekranli bo‘limlar Mini App’ning tegishli sahifasini ochadi.

### Admin bildirishnomalari (Telegram guruh)

1. Telegram’da guruh yarating va botni qo‘shing.
2. Guruhda `/chatid` yozing — bot chat ID’ni yuboradi (masalan `-1001234567890`).
3. Admin → Sozlamalar → **Admin chat ID** ga kiriting, saqlang va **“Test xabar yuborish”** tugmasini bosing.

Yangi qabul va konsultatsiya so‘rovlari guruhga **✅ Tasdiqlash / ❌ Bekor qilish** tugmalari bilan keladi. Tugma bosilganda mijozga avtomatik xabar ketadi.

### Web’da “Telegram orqali kirish”

Parol ham, SMS ham kerak emas. Sayt bir martalik deep-link yaratadi (`t.me/<bot>?start=login_…`). Foydalanuvchi botda Start bosadi, sahifa esa avtomatik kiradi. Shundan keyin “Mening qabullarim” barcha qurilmalarda ko‘rinadi.

### Eslatmalar (cron)

`GET /api/cron/reminders` qabuldan 24 va 2 soat oldin eslatma yuboradi (Sozlamalarda o‘zgartiriladi). Har bir eslatma faqat bir marta ketadi.

- **Vercel Hobby** cron’ni kuniga faqat 1 marta ishga tushiradi. `vercel.json` da har kuni 09:00 (Toshkent) ga sozlangan.
- 2 soatlik eslatmalar uchun [cron-job.org](https://cron-job.org) da har **10–15 daqiqada** quyidagi manzilga so‘rov qo‘ying:
  `https://<domen>/api/cron/reminders?secret=<CRON_SECRET>`

Bot token yo‘q bo‘lsa, xabarlar yuborilmaydi. Ular `notifications` jadvaliga `SKIPPED` holatida yoziladi, dev rejimida esa konsolga chiqadi.

---

## 3. Deploy (hozirgi holat: Vercel + Neon + Vercel Blob, $0)

**Production:** https://dentacare-peach.vercel.app — Vercel loyihasi `bek-community/dentacare`, funksiyalar `fra1` (Frankfurt) mintaqasida.

| Qism | Xizmat |
|---|---|
| Sayt, API, cron | Vercel (Hobby) |
| PostgreSQL | Neon (Vercel Marketplace, Free, Frankfurt) — `DATABASE_URL` (pooled) / `DATABASE_URL_UNPOOLED` |
| Rasmlar | Vercel Blob (public store `dentacare-uploads`) — `BLOB_READ_WRITE_TOKEN` |
| Bot | Telegram webhook → `/api/telegram/webhook` |

Production sirlari Vercel'da saqlanadi. Ularning lokal nusxasi `.env.vercel` faylida turadi (git'ga ham, Vercel'ga ham yuklanmaydi). Bu faylni Next.js o'qimaydi.

**Production bazasi bilan ishlash** (`.env.vercel` orqali):

```bash
node scripts/with-prod-env.mjs npx prisma migrate deploy
```

```bash
node scripts/with-prod-env.mjs npm run bot:setup
```

**Yangi versiyani chiqarish:**

```bash
vercel deploy --prod
```

Schema o'zgargan bo'lsa, deploy'dan oldin `migrate deploy` ni ishga tushiring.

> Production webhook yoqilgan paytda `npm run bot:dev` ni ishga tushirmang — u webhook'ni o'chiradi. Lokal sinov uchun alohida test bot ishlating yoki keyin `bot:setup` ni qayta bajaring.

**Muqobil:** Supabase (baza + Storage) — `DATABASE_URL`/`DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` kiritilsa, kod Supabase Storage'ga avtomatik o'tadi.

### Admin panel botning ichida (Mini App, Telegram ID orqali)

Bot ichida parol yo'q: kirish **faqat Telegram user ID** bo'yicha tekshiriladi (imzolangan initData).

- Admin botda **🛠 Admin panel** tugmasi yoki `/admin` bilan panelni Mini App sifatida ochadi.
- Ruxsati yo'q odam `/admin` yoki `/id` yozsa, bot uning ID raqamini ko'rsatadi.
- **Admin qo'shish:** Admin panel → **Adminlar** → Telegram ID + ism → “Qo'shish”. Yoki “Botga yaqinda yozganlar” ro'yxatidan **Admin qilish**. Yangi adminga bot o'zi xabar va tugma yuboradi.
- O'chirish ham shu sahifada. O'zingizni va oxirgi adminni o'chirib bo'lmaydi.
- Brauzerdan kirish uchun email + parol saqlanib qoladi (`/admin/login`). Telegram'dagi adminlarga email shart emas.

> **Production'ga chiqishdan oldin:** Vercel Hobby notijorat foydalanish uchun mo'ljallangan — real klinika uchun Pro yoki boshqa hosting kerak. Neon Free faolsiz paytda bazani “uxlatadi” (birinchi so'rov ~1 soniya sekinroq bo'ladi). O'zbekistonning shaxsga doir ma'lumotlar qonunidagi lokalizatsiya talabini yurist bilan aniqlang. Kod oddiy PostgreSQL ustida ishlaydi, shuning uchun mahalliy serverga ko'chirish oson.

---

## 4. Loyiha tuzilmasi

```
prisma/                 schema.prisma, migrations, seed.ts (demo ma’lumotlar)
scripts/                local-db.mjs, bot-setup.ts, gen-illustrations.mjs
public/illustrations/   3D uslubdagi SVG tish illustratsiyalari
src/
  app/
    (site)/             Web App sahifalari
    tg/                 Telegram Mini App sahifalari
    admin/              Admin Panel (login, (panel)/…, actions/ — server actions)
    api/                Route handlers: bron, slotlar, auth, bot webhook, cron, admin upload
  components/
    ui/                 Dizayn tizimi (Button, Field, Sheet, Calendar, TimeSlots…)
    screens/            Mini App va mobil web uchun umumiy ekranlar (bron, qabullarim…)
    layout/ admin/ telegram/
  server/               Domen logikasi: availability (slotlar), booking, consultations,
                        notify (Telegram xabarlar), auth, telegram/ (bot, initData)
  i18n/                 uz/ru lug‘atlar
  lib/                  Vaqt (Asia/Tashkent), telefon, formatlash, slot hisoblash
tests/                  Vitest testlari
```

**Muhim tamoyillar**

- Vaqt bazada UTC’da saqlanadi va Toshkent vaqtida (UTC+5) ko‘rsatiladi (`src/lib/time.ts`).
- Bir slotga ikki kishi yozilmasligi uchun tranzaksiyada shifokor qatori bloklanadi (`SELECT … FOR UPDATE`, `src/server/booking.ts`). Bu test bilan tekshirilgan.
- Mini App so‘rovlari `Authorization: tma <initData>` bilan keladi va server HMAC orqali tekshiradi. Web cookie’lari imzolangan.
- Kontent `{ uz, ru }` JSON maydonlarda, UI matnlari `src/i18n/dictionaries.ts` da.
- Xizmat yoki shifokor o‘chirilmaydi — arxivlanadi (`isActive=false`), shunda eski qabullar buzilmaydi.

## Litsenziya / License

DentaCare'ning loyiha kodi [MIT litsenziyasi](LICENSE) asosida tarqatiladi.
Tashqi rasmlar, brendlar va kutubxonalar o‘z egalarining shartlariga amal qiladi; ular ushbu MIT litsenziyasiga kirmaydi.

DentaCare's original code is distributed under the [MIT License](LICENSE).
Third-party images, branding, and dependencies are not covered by this license and remain subject to their respective terms.
