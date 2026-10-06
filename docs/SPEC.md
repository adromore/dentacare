# DentaCare — Texnik spetsifikatsiya (v2)

Kichik stomatologiya klinikasi uchun: **Telegram Mini App + Responsive Web + Admin Panel + Telegram Bot**.
Bitta Next.js loyiha, bitta backend, bitta PostgreSQL baza.

> Bu hujjat dastlabki prompt + tahlil natijasida qabul qilingan qarorlarni birlashtiradi.
> Yangi funksiya qo‘shishdan oldin shu yerga yozing.

---

## 1. Qabul qilingan qarorlar

| # | Mavzu | Qaror |
|---|---|---|
| 1 | Web'da identifikatsiya | Qabulga yozilish **loginsiz**. Brauzer o‘zi yaratgan qabullarni imzolangan cookie orqali ko‘radi. Barcha qabullarni ko‘rish uchun **Telegram orqali kirish** (bot deep-link + polling). SMS yo‘q. |
| 2 | Avto-tasdiqlash | Sozlamalarda `autoConfirm` toggle. **Default: o‘chiq** (admin qo‘lda tasdiqlaydi). |
| 3 | Bepul konsultatsiya | Bu **so‘rov (lead)** — shifokor slotini band qilmaydi. Admin “Qabulga aylantirish” orqali shifokor + vaqt biriktiradi. |
| 4 | Tillar | **uz (lotin) + ru + en**, har doim **o‘zbek tilida ochiladi** (Telegram ilova tiliga qaralmaydi). UI matnlari lug‘atda, DB'dagi kontent `{uz, ru, en}` JSON maydonlarda (bo‘sh bo‘lsa — uz). Botda `/lang`, tanlov `telegram_users` jadvalida saqlanadi. |
| 5 | Admin bildirishnomalari | Telegram guruhiga, inline tugmalar bilan (✅ Tasdiqlash / ❌ Bekor qilish). |
| 6 | Rasmlar | Demo: o‘zimizning SVG tish illustratsiyalari + Unsplash (hotlink). Admin o‘z rasmlarini yuklaydi. |
| 7 | Statuslar | Yagona enum: `NEW` Yangi · `CONFIRMED` Tasdiqlangan · `COMPLETED` Yakunlangan · `CANCELLED` Bekor qilingan · `NO_SHOW` Kelmadi (faqat qabul uchun). |
| 8 | Vaqt mintaqasi | `Asia/Tashkent` (UTC+5, DST yo‘q). DB'da UTC, ekranda Toshkent vaqti. |
| 9 | Double booking | Server tranzaksiyada shifokor qatorini `SELECT … FOR UPDATE` bilan bloklab, kesishishni tekshiradi. |
| 10 | O‘chirish | Xizmat/shifokor o‘chirilmaydi — **arxivlanadi** (`isActive=false`). |
| 11 | Telegram tema | Mini App doim **light** (brend ranglari), Telegram header/background ranglari moslanadi. |
| 12 | Admin | Bitta rol. Email + parol (scrypt hash), imzolangan sessiya cookie. |

## 2. Arxitektura

```
Next.js (App Router, TypeScript, Tailwind v4)
├── /(site)/*        Responsive Web (desktop header, mobil'da bottom nav)
├── /tg/*            Telegram Mini App (har doim mobil layout)
├── /admin/*         Admin Panel
├── /api/*           Route handlers (mijoz API, bot webhook, cron)
└── src/server/*     Domen logikasi (slots, booking, notify, auth)
PostgreSQL (Supabase) ← Prisma 7 (adapter-pg)
Telegram Bot (grammY, webhook) ─ /api/telegram/webhook
```

Mini App va mobil web **bir xil ekran komponentlarini** ishlatadi (`src/components/screens`). Farq faqat:
- auth: Mini App — `Authorization: tma <initData>` header; Web — cookie;
- Telegram imkoniyatlari: BackButton, requestContact, requestWriteAccess, haptic.

### Identifikatsiya modeli
- `Client` — telefon bo‘yicha yagona (`+998XXXXXXXXX`).
- `Client.telegramId` faqat **tasdiqlangan** hollarda bog‘lanadi: yangi mijozni Telegram foydalanuvchisi yaratganda yoki `requestContact` orqali telefon tasdiqlanganda.
- `Appointment.bookedByTelegramId` — qabulni kim yaratgan. “Mening qabullarim” = `client.telegramId = me` **yoki** `bookedByTelegramId = me` (+ web'da cookie'dagi ID'lar).
- Web'da “Telegramda eslatma olish” deep-link — shu brauzerda yaratilgan qabullarga `bookedByTelegramId` qo‘yadi.

## 3. Mijoz oqimlari

**Qabulga yozilish:** Xizmat → Shifokor (yoki “Farqi yo‘q”) → Sana + vaqt → Ma’lumotlar → Tasdiqlash → Success.
- Xizmat sahifasidan kelsa xizmat, shifokor kartasidan kelsa shifokor oldindan tanlanadi.
- Faqat tanlangan xizmatni bajaradigan shifokorlar ko‘rinadi.
- Slot yo‘q kunda — “Eng yaqin bo‘sh sana”.

**Bepul konsultatsiya:** Ism + Telefon → Sana + qulay vaqt → (izoh) → Yuborish → Admin panel + admin Telegram guruhi.

**Mening qabullarim:** Faol / O‘tgan. Faolda “O‘zgartirish”, “Bekor qilish” (cutoff'dan oldin). O‘tganda “Qayta yozilish”.

## 4. Bron qoidalari (Sozlamalardan o‘zgaradi)

| Sozlama | Default |
|---|---|
| Slot qadami | 30 daqiqa |
| Oldinga yozish chegarasi | 30 kun |
| Minimal oldindan yozish | 120 daqiqa |
| Mijoz o‘zgartirish/bekor qilish chegarasi | qabulgacha 3 soat |
| Eslatmalar | qabuldan 24 va 2 soat oldin |
| Avto-tasdiqlash | o‘chiq |

Slot = shifokorning hafta kuni jadvali − tushlik − dam olish kunlari (`doctor_time_off`) − band qabullar (`NEW`, `CONFIRMED`) − o‘tgan vaqt/lead time. Uzun xizmat bir nechta slotni egallaydi.

## 5. Telegram

**Bot menyusi (reply keyboard):** 🦷 Bepul konsultatsiya · 📅 Qabulga yozilish · 👨‍⚕️ Shifokorlar · 🩺 Xizmatlar · 📋 Mening qabullarim · ☎️ Bog‘lanish. Asosiy tugma: “DentaCare'ni ochish” (menu button + inline web_app).
Web sahifali punktlar Mini App'ning tegishli sahifasini ochadi (kod takrorlanmaydi).

**Bildirishnomalar:**

| Hodisa | Mijozga | Admin guruhiga |
|---|---|---|
| Qabul yaratildi | “So‘rov qabul qilindi” yoki (autoConfirm) “Tasdiqlandi” | ✅/❌ tugmalar bilan |
| Tasdiqlandi | “🦷 Qabulingiz tasdiqlandi!” | — |
| Ko‘chirildi | yangi vaqt | mijoz ko‘chirsa |
| Bekor qilindi | klinika bekor qilsa | mijoz bekor qilsa |
| Eslatma | 24 va 2 soat oldin | — |
| Konsultatsiya | “So‘rovingiz qabul qilindi” | ✅/❌ tugmalar bilan |

Bot faqat /start bosgan yoki `allows_write_to_pm` bergan foydalanuvchiga yoza oladi — Mini App success ekranida `requestWriteAccess` taklif qilinadi.
Admin guruh ID: guruhga botni qo‘shib `/chatid` yuboriladi → Sozlamalarga kiritiladi.

**Eslatmalar scheduler'i:** `/api/cron/reminders` (`CRON_SECRET` bilan). Vercel Hobby cron kuniga 1 marta → 2 soatlik eslatma uchun cron-job.org (har 10–15 daqiqa).

## 6. Admin Panel

Dashboard · Qabullar · Bepul konsultatsiyalar · Mijozlar · Shifokorlar · Xizmatlar · Jadval · Sozlamalar.
- **Jadval** = qabullar kalendari (kun ko‘rinishi, shifokor filtri). Shifokor ish vaqti → Shifokorlar sahifasida.
- Admin panel mobil'ga moslashgan (ayniqsa Qabullar va Jadval).

## 7. Database

`clients`, `admins`, `doctors`, `services`, `doctor_services`, `doctor_schedules`, `doctor_time_off`, `appointments`, `consultations`, `notifications`, `settings`, `auth_tokens`, `telegram_users` (bot tili).

## 8. Qilinmaydi (scope tashqarisi)

CRM pipeline, ombor, buxgalteriya, IP telefoniya, odontogramma, tibbiy tarix, blog, chat/xabarlar moduli, katta analitika, lead scoring, rollar ierarxiyasi, ko‘p filial, SMS.

## 9. Production'ga o‘tishdan oldin

- Vercel Hobby — notijorat. Real klinika uchun Pro yoki boshqa hosting.
- Supabase free 7 kun faolsiz qolsa pauza qiladi, avtomatik backup yo‘q.
- O‘zbekiston “Shaxsga doir ma’lumotlar to‘g‘risida”gi qonuni: fuqarolar ma’lumotlarini O‘zbekiston hududida saqlash talabi — yurist bilan aniqlang. Kod oddiy PostgreSQL ustida, vendor lock-in yo‘q.

## 10. Qabul mezonlari (Definition of Done)

- [x] Bitta slotga ikki parallel so‘rov → bittasi `409 SLOT_TAKEN` (`tests/booking.test.ts`).
- [x] Soxta `initData` rad etiladi → `401` (`tests/init-data.test.ts`, `assertViewer`).
- [x] Mini App'da yaratilgan qabul admin panelda ko‘rinadi. Web'da Telegram login'dan keyin ko‘rinishi uchun bot token kerak — real bot bilan tekshirilsin.
- [x] Admin tasdiqlasa mijozga Telegram xabar ketadi (token bo‘lsa), aks holda `notifications` jadvalida `SKIPPED`.
- [x] Mobil (360px) va planshet (768px) da gorizontal scroll yo‘q — 30 ta sahifa tekshirilgan.
- [x] uz ↔ ru almashtirish UI va DB kontentini o‘zgartiradi.
- [x] Bot oqimlari (start, login/link deep-link, admin tugmalari, /chatid) — `tests/bot.test.ts` (Telegram API mock bilan).
