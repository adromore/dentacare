import type { Metadata } from "next";
import { requireAdmin } from "@/server/auth/admin";
import { prisma } from "@/server/db";
import { getSettings } from "@/server/settings";
import { AdminShell } from "@/components/admin/admin-shell";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const admin = await requireAdmin();
  const [settings, appointments, consultations] = await Promise.all([
    getSettings(),
    prisma.appointment.count({ where: { status: "NEW", startsAt: { gte: new Date() } } }),
    prisma.consultation.count({ where: { status: "NEW" } }),
  ]);
  return (
    <AdminShell admin={admin} clinicName={settings.clinicName} counts={{ appointments, consultations }}>
      {children}
    </AdminShell>
  );
}
