import { cookies } from "next/headers";
import { parseInitData } from "../telegram/init-data";
import type { TelegramUser } from "../telegram/types";
import { signValue, verifyValue } from "./sign";

// Who is calling the customer API:
// - Mini App: `Authorization: tma <initData>` (cookies are unreliable inside the Telegram Web iframe)
// - Web: `dc_session` cookie after "Login with Telegram", plus `dc_guest` with bookings made in this browser.

export const SESSION_COOKIE = "dc_session";
export const GUEST_COOKIE = "dc_guest";
const SESSION_MAX_AGE = 60 * 60 * 24 * 90;
const GUEST_MAX_AGE = 60 * 60 * 24 * 365;
const GUEST_LIMIT = 30;

export type Viewer = {
  telegram: TelegramUser | null;
  via: "miniapp" | "web";
  guestAppointmentIds: string[];
  guestConsultationIds: string[];
};

type GuestPayload = { a: string[]; c: string[] };
type SessionPayload = { tg: TelegramUser };

export function devTelegramAuthEnabled() {
  return process.env.NODE_ENV !== "production" && process.env.DEV_TELEGRAM_AUTH === "1";
}

/** The fake dev user is only honoured for requests made to localhost (never through a tunnel). */
function isLocalRequest(req: Request) {
  if (req.headers.get("cf-connecting-ip")) return false; // came through a Cloudflare tunnel
  const local = (h: string | null) => !h || ["localhost", "127.0.0.1"].includes(h.split(":")[0]);
  return Boolean(req.headers.get("host")) && local(req.headers.get("host")) && local(req.headers.get("x-forwarded-host"));
}

function telegramFromAuthHeader(header: string, req: Request): TelegramUser | null {
  const [scheme, ...rest] = header.split(" ");
  const value = rest.join(" ");
  if (scheme === "tma") return parseInitData(value, process.env.TELEGRAM_BOT_TOKEN ?? "");
  if (scheme === "dev" && devTelegramAuthEnabled() && isLocalRequest(req)) {
    try {
      const user = JSON.parse(decodeURIComponent(value)) as TelegramUser;
      return user?.id ? { ...user, id: String(user.id) } : null;
    } catch {
      return null;
    }
  }
  return null;
}

export async function getViewer(req: Request): Promise<Viewer> {
  const header = req.headers.get("authorization");
  if (header) {
    // A Mini App request: an invalid header must not fall back to cookies.
    return { telegram: telegramFromAuthHeader(header, req), via: "miniapp", guestAppointmentIds: [], guestConsultationIds: [] };
  }
  return getWebViewer();
}

/** Viewer from cookies (web pages and web API calls). */
export async function getWebViewer(): Promise<Viewer> {
  const jar = await cookies();
  const guest = verifyValue<GuestPayload>(jar.get(GUEST_COOKIE)?.value);
  const session = verifyValue<SessionPayload>(jar.get(SESSION_COOKIE)?.value);
  return {
    telegram: session?.tg ?? null,
    via: "web",
    guestAppointmentIds: guest?.a ?? [],
    guestConsultationIds: guest?.c ?? [],
  };
}

const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge,
});

/** Remember bookings made in this browser (web only). */
export async function rememberGuestItems(items: { appointmentId?: string; consultationId?: string }) {
  const jar = await cookies();
  const current = verifyValue<GuestPayload>(jar.get(GUEST_COOKIE)?.value) ?? { a: [], c: [] };
  const a = items.appointmentId ? [items.appointmentId, ...current.a.filter((x) => x !== items.appointmentId)] : current.a;
  const c = items.consultationId ? [items.consultationId, ...current.c.filter((x) => x !== items.consultationId)] : current.c;
  jar.set(GUEST_COOKIE, signValue({ a: a.slice(0, GUEST_LIMIT), c: c.slice(0, GUEST_LIMIT) }, GUEST_MAX_AGE), cookieOptions(GUEST_MAX_AGE));
}

export async function setWebSession(tg: TelegramUser) {
  (await cookies()).set(SESSION_COOKIE, signValue({ tg }, SESSION_MAX_AGE), cookieOptions(SESSION_MAX_AGE));
}

export async function clearWebSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
