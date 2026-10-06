import { getAppointmentForViewer } from "@/server/booking";
import { getViewer } from "@/server/auth/viewer";
import { errorResponse } from "@/server/errors";
import { assertViewer } from "@/server/http";
import { toAppointmentDTOs } from "@/server/queries";
import { getLocale } from "@/i18n/server";

export async function GET(req: Request, ctx: RouteContext<"/api/appointments/[id]">) {
  try {
    const { id } = await ctx.params;
    const viewer = await getViewer(req);
    assertViewer(viewer);
    const appointment = await getAppointmentForViewer(id, viewer);
    const [dto] = await toAppointmentDTOs([appointment], await getLocale());
    return Response.json({ appointment: { ...dto, serviceId: appointment.serviceId, doctorId: appointment.doctorId } });
  } catch (err) {
    return errorResponse(err);
  }
}
