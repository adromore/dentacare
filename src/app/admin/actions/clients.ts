"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/server/auth/admin";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";
import { normalizePhone } from "@/lib/phone";
import { run, type ActionResult } from "./common";

export async function updateClientAction(id: string, input: { name: string; phone: string; note: string }): Promise<ActionResult> {
  await requireAdmin();
  return run(async () => {
    const name = input.name.trim();
    if (name.length < 2) throw new AppError("NAME_REQUIRED");
    const phone = normalizePhone(input.phone);
    if (!phone) throw new AppError("INVALID_PHONE");
    const other = await prisma.client.findUnique({ where: { phone } });
    if (other && other.id !== id) throw new AppError("VALIDATION", "Bu raqam boshqa mijozga tegishli");
    await prisma.client.update({ where: { id }, data: { name, phone, note: input.note.trim() || null } });
    revalidatePath(`/admin/clients/${id}`);
    return null;
  });
}
