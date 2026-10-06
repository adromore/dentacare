import { listViewerAppointments } from "@/server/booking";
import { listViewerConsultations } from "@/server/consultations";
import { getViewer } from "@/server/auth/viewer";
import { errorResponse } from "@/server/errors";
import { assertViewer } from "@/server/http";
import { toAppointmentDTOs, toConsultationDTO } from "@/server/queries";
import { getLocale } from "@/i18n/server";
import { getSettings } from "@/server/settings";

export async function GET(req: Request) {
  try {
    const viewer = await getViewer(req);
    assertViewer(viewer);
    const [appointments, consultations] = await Promise.all([listViewerAppointments(viewer), listViewerConsultations(viewer)]);
    return Response.json({
      appointments: await toAppointmentDTOs(appointments, await getLocale()),
      // Converted consultations already appear as appointments.
      consultations: consultations.filter((c) => !c.appointmentId).map(toConsultationDTO),
      loggedIn: Boolean(viewer.telegram),
      cutoffHours: (await getSettings()).cancelCutoffHours,
      via: viewer.via,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
