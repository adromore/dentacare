import { after } from "next/server";
import { z } from "zod";
import { createAppointment } from "@/server/booking";
import { getViewer, rememberGuestItems, devTelegramAuthEnabled } from "@/server/auth/viewer";
import { errorResponse, AppError } from "@/server/errors";
import { assertViewer, readJson } from "@/server/http";
import { notifyAppointmentCreated } from "@/server/notify";
import { toAppointmentDTOs } from "@/server/queries";
import { parseContactResponse } from "@/server/telegram/init-data";
import { getLocale } from "@/i18n/server";
import { normalizePhone } from "@/lib/phone";

const schema = z.object({
  serviceId: z.string().min(1),
  doctorId: z.string().min(1).nullable(),
  dateKey: z.string(),
  time: z.string(),
  name: z.string().max(100),
  phone: z.string().max(30),
  telegramUsername: z.string().max(64).nullish(),
  comment: z.string().max(500).nullish(),
  consent: z.boolean(),
  contactResponse: z.string().max(4096).nullish(),
});

export async function POST(req: Request) {
  try {
    const body = await readJson(req, schema);
    if (!body.consent) throw new AppError("CONSENT_REQUIRED");
    const viewer = await getViewer(req);
    assertViewer(viewer);
    const locale = await getLocale();

    // Phone shared via Telegram's requestContact is signed by Telegram → verified.
    let phoneVerified = false;
    if (viewer.telegram && body.contactResponse) {
      const shared =
        body.contactResponse === "dev" && devTelegramAuthEnabled()
          ? body.phone
          : parseContactResponse(body.contactResponse, process.env.TELEGRAM_BOT_TOKEN ?? "", viewer.telegram.id);
      phoneVerified = Boolean(shared && normalizePhone(shared) === normalizePhone(body.phone));
    }

    const appointment = await createAppointment({
      serviceId: body.serviceId,
      doctorId: body.doctorId,
      dateKey: body.dateKey,
      time: body.time,
      name: body.name,
      phone: body.phone,
      telegramUsername: body.telegramUsername,
      comment: body.comment,
      source: viewer.via === "miniapp" ? "TELEGRAM" : "WEB",
      telegram: viewer.telegram,
      phoneVerified,
      locale,
    });

    if (viewer.via === "web") await rememberGuestItems({ appointmentId: appointment.id });
    after(() => notifyAppointmentCreated(appointment.id));

    const [dto] = await toAppointmentDTOs([appointment], locale);
    return Response.json({ appointment: dto }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
