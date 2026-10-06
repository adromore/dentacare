"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/server/auth/admin";
import { prisma } from "@/server/db";
import { AppError } from "@/server/errors";
import { run, type ActionResult } from "./common";

const localized = z.object({ uz: z.string().trim(), ru: z.string().trim(), en: z.string().trim().default("") });

const serviceSchema = z.object({
  slug: z.string().trim(),
  name: localized.refine((v) => v.uz.length > 1, "Xizmat nomini kiriting"),
  shortDescription: localized,
  description: localized,
  benefits: z.object({ uz: z.array(z.string()), ru: z.array(z.string()), en: z.array(z.string()).default([]) }),
  category: z.string().min(1),
  imageUrl: z.string().trim(),
  priceType: z.enum(["FIXED", "FROM", "FREE"]),
  price: z.coerce.number().int().min(0),
  durationMin: z.coerce.number().int().min(10, "Davomiylik kamida 10 daqiqa").max(480),
  isActive: z.boolean(),
  sortOrder: z.coerce.number().int(),
});

export type ServiceInput = z.infer<typeof serviceSchema>;

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[ʻʼ'‘’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export async function saveServiceAction(id: string | null, input: ServiceInput): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();
  return run(async () => {
    const parsed = serviceSchema.safeParse(input);
    if (!parsed.success) throw new AppError("VALIDATION", parsed.error.issues[0]?.message);
    const s = parsed.data;
    const slug = slugify(s.slug || s.name.uz);
    if (!slug) throw new AppError("VALIDATION", "Slug notoʻgʻri");
    const taken = await prisma.service.findUnique({ where: { slug } });
    if (taken && taken.id !== id) throw new AppError("VALIDATION", `“${slug}” slug band`);

    const clean = (list: string[]) => list.map((x) => x.trim()).filter(Boolean);
    const data = {
      slug,
      name: s.name,
      shortDescription: s.shortDescription,
      description: s.description,
      benefits: { uz: clean(s.benefits.uz), ru: clean(s.benefits.ru), en: clean(s.benefits.en) },
      category: s.category,
      imageUrl: s.imageUrl || null,
      priceType: s.priceType,
      price: s.priceType === "FREE" ? 0 : s.price,
      durationMin: s.durationMin,
      isActive: s.isActive,
      sortOrder: s.sortOrder,
    };
    const saved = id ? await prisma.service.update({ where: { id }, data }) : await prisma.service.create({ data });
    revalidatePath("/", "layout");
    return { id: saved.id };
  });
}
