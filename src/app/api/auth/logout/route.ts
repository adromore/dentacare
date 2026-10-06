import { clearWebSession } from "@/server/auth/viewer";

export async function POST() {
  await clearWebSession();
  return Response.json({ ok: true });
}
