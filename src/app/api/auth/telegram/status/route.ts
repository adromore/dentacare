import type { NextRequest } from "next/server";
import { prisma } from "@/server/db";
import { setWebSession } from "@/server/auth/viewer";
import { errorResponse } from "@/server/errors";

/** Web login, step 2: the browser polls until the bot has confirmed the token. */
export async function GET(req: NextRequest) {
  try {
    const token = req.nextUrl.searchParams.get("token") ?? "";
    const row = await prisma.authToken.findUnique({ where: { token } });
    if (!row || row.kind !== "LOGIN" || row.expiresAt < new Date() || row.usedAt) {
      return Response.json({ status: "expired" });
    }
    if (!row.telegramId) return Response.json({ status: "pending" });

    await prisma.authToken.update({ where: { id: row.id }, data: { usedAt: new Date() } });
    const linked = await prisma.client.findUnique({ where: { telegramId: row.telegramId }, select: { telegramUsername: true } });
    await setWebSession({
      id: row.telegramId,
      firstName: row.telegramName ?? "",
      username: linked?.telegramUsername ?? undefined,
    });
    return Response.json({ status: "ok" });
  } catch (err) {
    return errorResponse(err);
  }
}
