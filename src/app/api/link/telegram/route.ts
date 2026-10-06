import { z } from "zod";
import { prisma } from "@/server/db";
import { getWebViewer } from "@/server/auth/viewer";
import { randomToken } from "@/server/auth/sign";
import { errorResponse, AppError } from "@/server/errors";
import { readJson } from "@/server/http";
import { botConfigured, botDeepLink } from "@/server/telegram/api";

const schema = z.object({ appointmentId: z.string().nullish(), consultationId: z.string().nullish() });

/**
 * "Get reminders in Telegram" after a web booking: a deep link that attaches
 * this browser's booking to whoever opens it in Telegram.
 */
export async function POST(req: Request) {
  try {
    if (!botConfigured()) return Response.json({ error: "NOT_CONFIGURED" }, { status: 503 });
    const body = await readJson(req, schema);
    const viewer = await getWebViewer();
    const appointmentIds = body.appointmentId && viewer.guestAppointmentIds.includes(body.appointmentId) ? [body.appointmentId] : [];
    const consultationIds =
      body.consultationId && viewer.guestConsultationIds.includes(body.consultationId) ? [body.consultationId] : [];
    if (!appointmentIds.length && !consultationIds.length) throw new AppError("NOT_FOUND");

    const token = randomToken();
    await prisma.authToken.create({
      data: { token, kind: "LINK", appointmentIds, consultationIds, expiresAt: new Date(Date.now() + 7 * 24 * 3600_000) },
    });
    return Response.json({ url: botDeepLink(`link_${token}`) });
  } catch (err) {
    return errorResponse(err);
  }
}
