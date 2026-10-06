import crypto from "node:crypto";
import type { TelegramUser } from "./types";

function hmac(key: crypto.BinaryLike, data: string) {
  return crypto.createHmac("sha256", key).update(data).digest();
}

function safeEqualHex(a: string, b: string) {
  const ab = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

/**
 * Validates data signed by Telegram for a Mini App (initData, requestContact response).
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 * Returns the fields when the hash matches and the data is not older than `maxAgeSec`.
 */
export function validateSignedData(raw: string, botToken: string, maxAgeSec = 24 * 60 * 60): Record<string, string> | null {
  if (!raw || !botToken) return null;
  const params = new URLSearchParams(raw);
  const hash = params.get("hash");
  if (!hash || !/^[0-9a-f]{64}$/i.test(hash)) return null;

  const secret = hmac("WebAppData", botToken);
  const entries = [...params.entries()].filter(([k]) => k !== "hash").sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const checkString = (list: [string, string][]) => list.map(([k, v]) => `${k}=${v}`).join("\n");

  // `signature` (Bot API 8.0+) is part of the hashed data; older clients don't send it.
  // Accept either form — both are HMACs only Telegram can produce.
  const candidates = [entries, entries.filter(([k]) => k !== "signature")];
  const valid = candidates.some((list) => safeEqualHex(hmac(secret, checkString(list)).toString("hex"), hash));
  if (!valid) return null;

  const authDate = Number(params.get("auth_date"));
  if (!authDate || Date.now() / 1000 - authDate > maxAgeSec) return null;

  return Object.fromEntries(entries);
}

type RawTelegramUser = {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  photo_url?: string;
  allows_write_to_pm?: boolean;
};

export function toTelegramUser(raw: RawTelegramUser): TelegramUser {
  return {
    id: String(raw.id),
    firstName: raw.first_name ?? "",
    lastName: raw.last_name,
    username: raw.username,
    languageCode: raw.language_code,
    photoUrl: raw.photo_url,
    allowsWriteToPm: raw.allows_write_to_pm,
  };
}

export function parseInitData(raw: string, botToken: string, maxAgeSec?: number): TelegramUser | null {
  const fields = validateSignedData(raw, botToken, maxAgeSec);
  if (!fields?.user) return null;
  try {
    return toTelegramUser(JSON.parse(fields.user));
  } catch {
    return null;
  }
}

/** Phone from a signed `requestContact` response, if it belongs to `telegramId`. */
export function parseContactResponse(raw: string, botToken: string, telegramId: string): string | null {
  const fields = validateSignedData(raw, botToken, 60 * 60);
  if (!fields?.contact) return null;
  try {
    const contact = JSON.parse(fields.contact) as { user_id?: number; phone_number?: string };
    if (String(contact.user_id) !== telegramId || !contact.phone_number) return null;
    return contact.phone_number;
  } catch {
    return null;
  }
}
