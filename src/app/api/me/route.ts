import { prisma } from "@/server/db";
import { getViewer } from "@/server/auth/viewer";
import { errorResponse } from "@/server/errors";
import { botConfigured, botUsername } from "@/server/telegram/api";

/** Who am I: Telegram identity (Mini App or web login) + the clinic's client record if linked. */
export async function GET(req: Request) {
  try {
    const viewer = await getViewer(req);
    let client: { name: string; phone: string } | null = null;
    if (viewer.telegram) {
      const linked = await prisma.client.findUnique({ where: { telegramId: viewer.telegram.id }, select: { name: true, phone: true } });
      const lastBooking = linked
        ? null
        : await prisma.appointment.findFirst({
            where: { bookedByTelegramId: viewer.telegram.id },
            orderBy: { createdAt: "desc" },
            select: { patientName: true, patientPhone: true },
          });
      client = linked ?? (lastBooking ? { name: lastBooking.patientName, phone: lastBooking.patientPhone } : null);
    }
    return Response.json({
      via: viewer.via,
      telegram: viewer.telegram,
      client,
      bot: { username: botUsername(), configured: botConfigured() },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
