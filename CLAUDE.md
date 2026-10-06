@AGENTS.md

# DentaCare — project notes

- Spec and decisions: `docs/SPEC.md` (read before adding features; keep scope small — no CRM/ERP modules).
- Local DB: `npm run db:local` (embedded PostgreSQL, no Docker) → `npm run db:deploy` → `npm run db:seed`.
- Checks: `npm run typecheck`, `npm run lint`, `npm test` (integration tests need the local DB + seed).
- Routes: web `src/app/(site)`, Mini App `src/app/tg`, admin `src/app/admin`, API `src/app/api`.
  Mini App and mobile web share screens in `src/components/screens`.
- Domain logic lives in `src/server/*` (slots: `availability.ts`, bookings: `booking.ts`, Telegram: `notify.ts`, `telegram/`).
- Times: stored UTC, clinic is Asia/Tashkent UTC+5 (no DST) — use helpers in `src/lib/time.ts`.
- Locales: uz (default, always first), ru, en. Content fields are `{ uz, ru, en }` JSON (falls back to uz); UI strings in `src/i18n/dictionaries.ts` (Uzbek uses ʻ/ʼ).
- Code and comments in English; UI copy in Uzbek/Russian. Admin panel is Uzbek only.
