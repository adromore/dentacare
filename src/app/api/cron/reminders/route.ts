import type { NextRequest } from "next/server";
import { sendDueReminders } from "@/server/notify";
import { errorResponse } from "@/server/errors";

/**
 * Sends due appointment reminders. Call every 10–15 minutes:
 *   Authorization: Bearer <CRON_SECRET>   (Vercel Cron sends this automatically)
 *   or ?secret=<CRON_SECRET>               (cron-job.org etc.)
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const provided = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? req.nextUrl.searchParams.get("secret");
  if (!secret || provided !== secret) return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
  try {
    return Response.json(await sendDueReminders());
  } catch (err) {
    return errorResponse(err);
  }
}
