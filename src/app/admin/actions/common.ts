import { AppError } from "@/server/errors";

export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string };

const MESSAGES: Record<string, string> = {
  SLOT_TAKEN: "Bu vaqt band yoki shifokor ish vaqtiga toʻgʻri kelmaydi",
  NOT_FOUND: "Maʼlumot topilmadi",
  TOO_LATE: "Qabulgacha juda kam vaqt qoldi",
  INVALID_PHONE: "Telefon raqami notoʻgʻri",
  NAME_REQUIRED: "Ismni kiriting",
  VALIDATION: "Maʼlumotlar notoʻgʻri",
};

/** Runs an admin action and converts errors into a message for the UI. */
export async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (err) {
    if (err instanceof AppError) {
      const base = MESSAGES[err.code] ?? err.code;
      return { ok: false, error: err.code === "VALIDATION" && err.message !== "VALIDATION" ? `${base}: ${err.message}` : base };
    }
    // redirect() from requireAdmin must propagate
    if (err && typeof err === "object" && "digest" in err && String((err as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")) throw err;
    console.error(err);
    return { ok: false, error: err instanceof Error ? err.message : "Xatolik yuz berdi" };
  }
}
