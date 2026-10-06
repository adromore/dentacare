import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { getAdminCatalog, getClientDetail } from "@/server/admin-queries";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { AppointmentsBoard, NewAppointmentButton } from "@/components/admin/appointments-board";
import { ClientEditor } from "@/components/admin/client-editor";
import { STATUS_LABELS, shortDate } from "@/components/admin/labels";
import { StatusBadge } from "@/components/ui/misc";

export default async function ClientPage({ params }: PageProps<"/admin/clients/[id]">) {
  const { id } = await params;
  const [data, catalog] = await Promise.all([getClientDetail(id), getAdminCatalog()]);
  if (!data) notFound();
  const { client } = data;

  return (
    <>
      <Link href="/admin/clients" className="mb-2 inline-flex items-center gap-1 text-sm text-muted hover:text-brand-600">
        <ChevronLeft className="size-4" /> Mijozlar
      </Link>
      <AdminPageHeader
        title={client.name}
        subtitle={`Mijoz ${new Date(client.createdAt).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent" })} dan beri · ${data.upcoming.length + data.past.length} ta qabul`}
        actions={<NewAppointmentButton catalog={catalog} prefill={{ patientName: client.name, patientPhone: client.phone }} />}
      />
      <div className="grid items-start gap-4 lg:grid-cols-[340px_1fr]">
        <ClientEditor client={client} />
        <div className="space-y-6">
          <section>
            <h2 className="mb-3 font-semibold text-ink">Kelgusi qabullar</h2>
            <AppointmentsBoard rows={data.upcoming} catalog={catalog} emptyText="Kelgusi qabullar yoʻq" createButton={false} />
          </section>
          <section>
            <h2 className="mb-3 font-semibold text-ink">Oldingi qabullar</h2>
            <AppointmentsBoard rows={data.past} catalog={catalog} emptyText="Oldingi qabullar yoʻq" createButton={false} />
          </section>
          {data.consultations.length ? (
            <section>
              <h2 className="mb-3 font-semibold text-ink">Konsultatsiya soʻrovlari</h2>
              <div className="card divide-y divide-line">
                {data.consultations.map((c) => (
                  <Link key={c.id} href={`/admin/consultations?id=${c.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-canvas">
                    <span className="text-sm text-ink">
                      {shortDate(c.dateKey)}, {c.time}
                      {c.comment ? <span className="text-muted"> · {c.comment}</span> : null}
                    </span>
                    <StatusBadge status={c.status} label={STATUS_LABELS[c.status]} />
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </>
  );
}
