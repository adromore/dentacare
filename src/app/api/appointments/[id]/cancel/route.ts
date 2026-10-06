import { after } from "next/server";
import { cancelAppointment, getAppointmentForViewer } from "@/server/booking";
import { getViewer } from "@/server/auth/viewer";
import { errorResponse } from "@/server/errors";
import { assertViewer } from "@/server/http";
import { notifyAppointmentCancelled } from "@/server/notify";
import { toAppointmentDTOs } from "@/server/queries";
import { getLocale } from "@/i18n/server";

export async function POST(req: Request, ctx: RouteContext<"/api/appointments/[id]/cancel">) {
  try {
    const { id } = await ctx.params;
    const viewer = await getViewer(req);
    assertViewer(viewer);
    await getAppointmentForViewer(id, viewer);
    const appointment = await cancelAppointment(id, "CLIENT");
    after(() => notifyAppointmentCancelled(id));
    const [dto] = await toAppointmentDTOs([appointment], await getLocale());
    return Response.json({ appointment: dto });
  } catch (err) {
    return errorResponse(err);
  }
}
