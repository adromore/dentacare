import type { Db } from "./db";
import type { TelegramUser } from "./telegram/types";

/**
 * Find or create the client for a booking.
 *
 * Clients are unique by phone. A Telegram account is linked to a client only when
 * that is safe: the client is newly created by this Telegram user, or the phone was
 * verified through Telegram contact sharing. Otherwise the booking still belongs to the
 * client by phone, and `bookedByTelegramId` on the booking gives the Telegram user access.
 */
export async function resolveClient(
  db: Db,
  input: {
    name: string;
    phone: string;
    telegram?: TelegramUser | null;
    telegramUsername?: string | null;
    phoneVerified?: boolean;
    locale?: string;
  },
) {
  const tg = input.telegram ?? null;
  const username = input.telegramUsername?.replace(/^@/, "") || tg?.username || null;

  if (tg) {
    const linked = await db.client.findUnique({ where: { telegramId: tg.id } });
    if (linked) {
      if (linked.phone !== input.phone && !(await db.client.findUnique({ where: { phone: input.phone } }))) {
        return db.client.update({ where: { id: linked.id }, data: { phone: input.phone } });
      }
      return linked;
    }
  }

  const existing = await db.client.findUnique({ where: { phone: input.phone } });
  if (existing) {
    const data: { telegramId?: string; telegramUsername?: string } = {};
    if (tg && input.phoneVerified && !existing.telegramId) data.telegramId = tg.id;
    if (!existing.telegramUsername && username) data.telegramUsername = username;
    return Object.keys(data).length ? db.client.update({ where: { id: existing.id }, data }) : existing;
  }

  return db.client.create({
    data: {
      name: input.name,
      phone: input.phone,
      telegramId: tg?.id ?? null,
      telegramUsername: username,
      locale: input.locale ?? "uz",
    },
  });
}
