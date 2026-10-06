import { prisma } from "@/server/db";
import { randomToken } from "@/server/auth/sign";
import { errorResponse } from "@/server/errors";
import { botConfigured, botDeepLink } from "@/server/telegram/api";

/** Web login, step 1: a one-time token the user confirms in the bot (t.me/<bot>?start=login_<token>). */
export async function POST() {
  try {
    if (!botConfigured()) return Response.json({ error: "NOT_CONFIGURED" }, { status: 503 });
    const token = randomToken();
    await prisma.authToken.create({
      data: { token, kind: "LOGIN", expiresAt: new Date(Date.now() + 10 * 60_000) },
    });
    return Response.json({ token, url: botDeepLink(`login_${token}`) });
  } catch (err) {
    return errorResponse(err);
  }
}
