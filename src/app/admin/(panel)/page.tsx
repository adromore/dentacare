import Link from "next/link";
import { CalendarCheck2, CalendarClock, Gift, Users } from "lucide-react";
import { getAdminCatalog, getDashboard } from "@/server/admin-queries";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { AppointmentsBoard, NewAppointmentButton } from "@/components/admin/appointments-board";
import { DailyBarChart } from "@/components/admin/bar-chart";
import { PendingList } from "@/components/admin/pending-list";
import { shortDate } from "@/components/admin/labels";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const [data, catalog] = await Promise.all([getDashboard(), getAdminCatalog()]);
  const kpis = [
    { label: "Bugungi qabullar", value: data.kpi.today, icon: CalendarCheck2, href: "/admin/schedule" },
    { label: "Tasdiqlash kutilmoqda", value: data.kpi.newAppointments, icon: CalendarClock, href: "/admin/appointments?status=NEW" },
    { label: "Bepul konsultatsiyalar", value: data.kpi.consultations, icon: Gift, href: "/admin/consultations" },
    { label: "Jami mijozlar", value: data.kpi.clients, icon: Users, href: "/admin/clients" },
  ];

  return (
    <>
      <AdminPageHeader
        title="Dashboard"
        subtitle={`Bugun: ${shortDate(data.today)}`}
        actions={<NewAppointmentButton catalog={catalog} className="hidden sm:inline-flex" />}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {kpis.map((k) => (
          <Link key={k.label} href={k.href} className="card flex items-start justify-between gap-3 p-4 transition-shadow hover:shadow-float sm:p-5">
            <div>
              <p className="text-sm text-muted">{k.label}</p>
              <p className="mt-1 text-3xl font-bold text-ink">{k.value}</p>
            </div>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
              <k.icon className="size-5" />
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:mt-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="card min-w-0 p-5">
          <h2 className="font-semibold text-ink">Oxirgi 7 kun qabullari</h2>
          <p className="text-xs text-muted">Bekor qilinganlarsiz</p>
          <div className="mt-3">
            <DailyBarChart data={data.last7} today={data.today} />
          </div>
        </section>
        <PendingList appointments={data.pendingAppointments} consultations={data.pendingConsultations} catalog={catalog} />
      </div>

      <section className="mt-4 lg:mt-6">
        <h2 className="mb-3 text-lg font-bold text-ink">Bugungi qabullar</h2>
        <AppointmentsBoard rows={data.todayAppointments} catalog={catalog} showDate={false} emptyText="Bugun qabullar yoʻq" />
      </section>
    </>
  );
}
