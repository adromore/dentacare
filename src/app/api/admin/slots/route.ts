import type { NextRequest } from "next/server";
import { getAdmin } from "@/server/auth/admin";
import { getDaySlots } from "@/server/availability";
import { errorResponse, AppError } from "@/server/errors";
import { isValidDateKey } from "@/lib/time";

/** Admin slot picker: ignores lead time / horizon; `exclude` lets an appointment keep its own slot. */
export async function GET(req: NextRequest) {
  try {
    if (!(await getAdmin())) throw new AppError("UNAUTHORIZED");
    const sp = req.nextUrl.searchParams;
    const serviceId = sp.get("serviceId");
    const doctorId = sp.get("doctorId");
    const date = sp.get("date") ?? "";
    if (!serviceId || !doctorId || !isValidDateKey(date)) throw new AppError("VALIDATION");
    const slots = await getDaySlots({
      serviceId,
      doctorId,
      dateKey: date,
      rules: { ignoreLead: true, ignoreHorizon: true, excludeAppointmentId: sp.get("exclude") ?? undefined },
    });
    return Response.json({ slots: slots.map((s) => s.time) });
  } catch (err) {
    return errorResponse(err);
  }
}
