import type { z } from "zod";
import { AppError } from "./errors";
import { prisma } from "./db";
import { viewerOwnsAppointment } from "./booking";
import type { Viewer } from "./auth/viewer";

export async function readJson<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T>> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new AppError("VALIDATION", "Invalid JSON");
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new AppError("VALIDATION", parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
  return parsed.data;
}

/** Mini App requests must carry valid Telegram auth. */
export function assertViewer(viewer: Viewer) {
  if (viewer.via === "miniapp" && !viewer.telegram) throw new AppError("UNAUTHORIZED");
}

export async function viewerOwns(appointmentId: string, viewer: Viewer) {
  const appt = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    select: { id: true, bookedByTelegramId: true, client: { select: { telegramId: true } } },
  });
  return Boolean(appt && viewerOwnsAppointment(appt, viewer));
}
