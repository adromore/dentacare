import type { NextRequest } from "next/server";
import { getMonthAvailability } from "@/server/availability";
import { getViewer } from "@/server/auth/viewer";
import { errorResponse, AppError } from "@/server/errors";
import { viewerOwns } from "@/server/http";

/** GET /api/availability?serviceId=&doctorId=any|<id>&month=YYYY-MM[&exclude=<appointmentId>] */
export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const serviceId = sp.get("serviceId");
    const month = sp.get("month") ?? "";
    const doctorId = sp.get("doctorId");
    const exclude = sp.get("exclude");
    if (!serviceId || !/^\d{4}-\d{2}$/.test(month)) throw new AppError("VALIDATION");

    const excludeAppointmentId = exclude && (await viewerOwns(exclude, await getViewer(req))) ? exclude : undefined;
    const result = await getMonthAvailability({
      serviceId,
      doctorId: doctorId && doctorId !== "any" ? doctorId : null,
      monthKey: month,
      rules: { excludeAppointmentId },
    });
    return Response.json(result);
  } catch (err) {
    return errorResponse(err);
  }
}
