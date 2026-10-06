import { after } from "next/server";
import { z } from "zod";
import { linkAdminTelegram, loginAdminByTelegram, verifyAdminCredentials } from "@/server/auth/admin";
import { errorResponse, AppError } from "@/server/errors";
import { readJson } from "@/server/http";
import { parseInitData } from "@/server/telegram/init-data";
import { announceAdminLinked } from "@/server/telegram/bot";

const schema = z.object({
  initData: z.string().min(1).max(4096),
  email: z.string().max(200).optional(),
  password: z.string().max(200).optional(),
});

/**
 * Admin panel opened inside the bot (Telegram Mini App).
 * - Telegram account already linked → session.
 * - Not linked yet → email + password once; on success this Telegram account is linked.
 */
export async function POST(req: Request) {
  try {
    const body = await readJson(req, schema);
    // Short validity window: an admin session must come from a fresh Mini App launch.
    const user = parseInitData(body.initData, process.env.TELEGRAM_BOT_TOKEN ?? "", 60 * 60);
    if (!user) throw new AppError("UNAUTHORIZED");

    if (await loginAdminByTelegram(user.id)) return Response.json({ ok: true });

    if (!body.email || !body.password) throw new AppError("FORBIDDEN", "NOT_LINKED");
    const admin = await verifyAdminCredentials(body.email, body.password);
    if (!admin) throw new AppError("FORBIDDEN", "BAD_CREDENTIALS");
    await linkAdminTelegram(admin.id, user.id);
    await loginAdminByTelegram(user.id);
    after(() => announceAdminLinked(user.id));
    return Response.json({ ok: true, linked: true });
  } catch (err) {
    return errorResponse(err);
  }
}
