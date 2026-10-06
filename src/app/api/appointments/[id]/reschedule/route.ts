import { after } from "next/server";
import { z } from "zod";
import { getAppointmentForViewer, rescheduleAppointment } from "@/server/booking";
import { getViewer } from "@/server/auth/viewer";
import { errorResponse } from "@/server/errors";
import { assertViewer, readJson } from "@/server/http";
import { notifyAppointmentRescheduled } from "@/server/notify";
import { toAppointmentDTOs } from "@/server/queries";
import { getLocale } from "@/i18n/server";

const schema = z.object({ dateKey: z.string(), time: z.string() });

export async function POST(req: Request, ctx: RouteContext<"/api/appointments/[id]/reschedule">) {
  try {
    const { id } = await ctx.params;
    const body = await readJson(req, schema);
    const viewer = await getViewer(req);
    assertViewer(viewer);
    await getAppointmentForViewer(id, viewer);
    const appointment = await rescheduleAppointment(id, body, { kind: "client" });
    after(() => notifyAppointmentRescheduled(id, "client"));
    const [dto] = await toAppointmentDTOs([appointment], await getLocale());
    return Response.json({ appointment: dto });
  } catch (err) {
    return errorResponse(err);
  }
}
