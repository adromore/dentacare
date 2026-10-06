import type { NextRequest } from "next/server";
import { getDaySlots } from "@/server/availability";
import { getViewer } from "@/server/auth/viewer";
import { errorResponse, AppError } from "@/server/errors";
import { viewerOwns } from "@/server/http";
import { isValidDateKey } from "@/lib/time";

/** GET /api/slots?serviceId=&doctorId=any|<id>&date=YYYY-MM-DD[&exclude=<appointmentId>] */
export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const serviceId = sp.get("serviceId");
    const date = sp.get("date") ?? "";
    const doctorId = sp.get("doctorId");
    const exclude = sp.get("exclude");
    if (!serviceId || !isValidDateKey(date)) throw new AppError("VALIDATION");

    const excludeAppointmentId = exclude && (await viewerOwns(exclude, await getViewer(req))) ? exclude : undefined;
    const slots = await getDaySlots({
      serviceId,
      doctorId: doctorId && doctorId !== "any" ? doctorId : null,
      dateKey: date,
      rules: { excludeAppointmentId },
    });
    return Response.json({ slots: slots.map((s) => ({ time: s.time, doctorIds: s.doctorIds })) });
  } catch (err) {
    return errorResponse(err);
  }
}
