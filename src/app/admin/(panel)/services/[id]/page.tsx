import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { prisma } from "@/server/db";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { ServiceForm } from "@/components/admin/service-form";
import type { ServiceInput } from "@/app/admin/actions/services";
import { asLocalizedList, asLocalizedText, tr } from "@/lib/localized";

export default async function ServiceEditPage({ params }: PageProps<"/admin/services/[id]">) {
  const { id } = await params;
  const isNew = id === "new";
  const service = isNew ? null : await prisma.service.findUnique({ where: { id } });
  if (!isNew && !service) notFound();

  const initial: ServiceInput = {
    slug: service?.slug ?? "",
    name: asLocalizedText(service?.name),
    shortDescription: asLocalizedText(service?.shortDescription),
    description: asLocalizedText(service?.description),
    benefits: asLocalizedList(service?.benefits),
    category: service?.category ?? "therapy",
    imageUrl: service?.imageUrl ?? "",
    priceType: service?.priceType ?? "FIXED",
    price: service?.price ?? 0,
    durationMin: service?.durationMin ?? 30,
    isActive: service?.isActive ?? true,
    sortOrder: service?.sortOrder ?? 0,
  };

  return (
    <>
      <Link href="/admin/services" className="mb-2 inline-flex items-center gap-1 text-sm text-muted hover:text-brand-600">
        <ChevronLeft className="size-4" /> Xizmatlar
      </Link>
      <AdminPageHeader title={isNew ? "Yangi xizmat" : tr(service!.name, "uz")} />
      <ServiceForm id={isNew ? null : id} initial={initial} />
    </>
  );
}
