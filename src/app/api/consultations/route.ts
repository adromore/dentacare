import { after } from "next/server";
import { z } from "zod";
import { createConsultation } from "@/server/consultations";
import { devTelegramAuthEnabled, getViewer, rememberGuestItems } from "@/server/auth/viewer";
import { errorResponse, AppError } from "@/server/errors";
import { assertViewer, readJson } from "@/server/http";
import { notifyConsultationCreated } from "@/server/notify";
import { toConsultationDTO } from "@/server/queries";
import { parseContactResponse } from "@/server/telegram/init-data";
import { getLocale } from "@/i18n/server";
import { normalizePhone } from "@/lib/phone";

const schema = z.object({
  name: z.string().max(100),
  phone: z.string().max(30),
  dateKey: z.string(),
  time: z.string(),
  comment: z.string().max(500).nullish(),
  consent: z.boolean(),
  contactResponse: z.string().max(4096).nullish(),
  /** Honeypot: real users never fill this hidden field. */
  website: z.string().max(200).nullish(),
});

export async function POST(req: Request) {
  try {
    const body = await readJson(req, schema);
    if (body.website) throw new AppError("VALIDATION");
    if (!body.consent) throw new AppError("CONSENT_REQUIRED");
    const viewer = await getViewer(req);
    assertViewer(viewer);

    let phoneVerified = false;
    if (viewer.telegram && body.contactResponse) {
      const shared =
        body.contactResponse === "dev" && devTelegramAuthEnabled()
          ? body.phone
          : parseContactResponse(body.contactResponse, process.env.TELEGRAM_BOT_TOKEN ?? "", viewer.telegram.id);
      phoneVerified = Boolean(shared && normalizePhone(shared) === normalizePhone(body.phone));
    }

    const consultation = await createConsultation({
      name: body.name,
      phone: body.phone,
      dateKey: body.dateKey,
      time: body.time,
      comment: body.comment,
      source: viewer.via === "miniapp" ? "TELEGRAM" : "WEB",
      telegram: viewer.telegram,
      phoneVerified,
      locale: await getLocale(),
    });

    if (viewer.via === "web") await rememberGuestItems({ consultationId: consultation.id });
    after(() => notifyConsultationCreated(consultation.id));
    return Response.json({ consultation: toConsultationDTO(consultation) }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
