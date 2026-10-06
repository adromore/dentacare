import { prisma } from "@/server/db";
import { getAdminCatalog, toAdminConsultation } from "@/server/admin-queries";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { ConsultationsList } from "@/components/admin/consultations-list";
import { FilterChips, Pager, SearchBox } from "@/components/admin/filters";
import type { ConsultationStatus, Prisma } from "@/generated/prisma/client";

export const metadata = { title: "Bepul konsultatsiyalar" };

const PAGE_SIZE = 30;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function ConsultationsPage({ searchParams }: PageProps<"/admin/consultations">) {
  const sp = await searchParams;
  const status = one(sp.status) || (sp.id ? "" : "NEW");
  const q = one(sp.q).trim();
  const page = Math.max(1, Number(one(sp.page)) || 1);
  const digits = q.replace(/\D/g, "");

  const base: Prisma.ConsultationWhereInput = q
    ? { OR: [{ name: { contains: q, mode: "insensitive" } }, ...(digits.length >= 3 ? [{ phone: { contains: digits } }] : [])] }
    : {};
  const where = { ...base, ...(status && status !== "ALL" ? { status: status as ConsultationStatus } : {}) };

  const [catalog, total, rows, groups, konsService] = await Promise.all([
    getAdminCatalog(),
    prisma.consultation.count({ where }),
    prisma.consultation.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    prisma.consultation.groupBy({ by: ["status"], where: base, _count: true }),
    prisma.service.findFirst({ where: { priceType: "FREE" }, orderBy: { sortOrder: "asc" }, select: { id: true } }),
  ]);
  const counts = Object.fromEntries(groups.map((g) => [g.status, g._count]));

  return (
    <>
      <AdminPageHeader title="Bepul konsultatsiyalar" subtitle="Mijoz bilan bogʻlaning, soʻng qabulga aylantiring yoki holatini belgilang" />
      <div className="mb-4 space-y-3">
        <FilterChips
          name="status"
          value={status}
          options={[
            { value: "NEW", label: "Yangi", count: counts.NEW ?? 0 },
            { value: "CONFIRMED", label: "Tasdiqlangan", count: counts.CONFIRMED ?? 0 },
            { value: "COMPLETED", label: "Yakunlangan", count: counts.COMPLETED ?? 0 },
            { value: "CANCELLED", label: "Bekor qilingan", count: counts.CANCELLED ?? 0 },
            { value: "ALL", label: "Barchasi" },
          ]}
        />
        <div className="max-w-md">
          <SearchBox placeholder="Ism yoki telefon" />
        </div>
      </div>
      <ConsultationsList rows={rows.map(toAdminConsultation)} catalog={catalog} consultationServiceId={konsService?.id ?? null} />
      <Pager page={page} total={total} pageSize={PAGE_SIZE} />
    </>
  );
}
