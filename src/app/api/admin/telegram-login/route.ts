import { z } from "zod";
import { loginAdminByTelegram } from "@/server/auth/admin";
import { errorResponse, AppError } from "@/server/errors";
import { readJson } from "@/server/http";
import { parseInitData } from "@/server/telegram/init-data";

const schema = z.object({ initData: z.string().min(1).max(4096) });

/** POST { initData } from the admin Mini App → admin session cookie if this Telegram user is a linked admin. */
export async function POST(req: Request) {
  try {
    const { initData } = await readJson(req, schema);
    // Short validity window: an admin session must come from a fresh Mini App launch.
    const user = parseInitData(initData, process.env.TELEGRAM_BOT_TOKEN ?? "", 60 * 60);
    if (!user) throw new AppError("UNAUTHORIZED");
    if (!(await loginAdminByTelegram(user.id))) throw new AppError("FORBIDDEN", "NOT_ADMIN");
    return Response.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
