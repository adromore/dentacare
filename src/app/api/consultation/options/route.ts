import type { NextRequest } from "next/server";
import { getConsultationDates, getConsultationTimes } from "@/server/availability";
import { getSettings } from "@/server/settings";
import { errorResponse } from "@/server/errors";
import { addDays, addMonths, isValidDateKey, monthKeyOf, todayKey } from "@/lib/time";

const MAX_DATES = 14;

/** GET /api/consultation/options[?date=YYYY-MM-DD] → next open days + preferred-time options for the chosen day */
export async function GET(req: NextRequest) {
  try {
    const settings = await getSettings();
    const today = todayKey();
    const last = addDays(today, settings.bookingHorizonDays);

    const dates: string[] = [];
    for (let month = monthKeyOf(today); month <= monthKeyOf(last) && dates.length < MAX_DATES; month = addMonths(month, 1)) {
      dates.push(...(await getConsultationDates(month)));
    }
    const list = dates.slice(0, MAX_DATES);

    const requested = req.nextUrl.searchParams.get("date") ?? "";
    const date = isValidDateKey(requested) && list.includes(requested) ? requested : (list[0] ?? null);
    const times = date ? await getConsultationTimes(date) : [];
    return Response.json({ dates: list, date, times });
  } catch (err) {
    return errorResponse(err);
  }
}
