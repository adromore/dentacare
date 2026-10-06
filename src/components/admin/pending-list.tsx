"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Gift } from "lucide-react";
import { setAppointmentStatusAction } from "@/app/admin/actions/appointments";
import { setConsultationStatusAction } from "@/app/admin/actions/consultations";
import type { AdminAppointment, AdminCatalog, AdminConsultation } from "@/server/admin-queries";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/misc";
import { useToast } from "@/components/ui/toast";
import { formatPhone } from "@/lib/phone";
import { shortDate } from "./labels";

/** Requests waiting for the administrator: new bookings and consultation requests. */
export function PendingList({
  appointments,
  consultations,
}: {
  appointments: AdminAppointment[];
  consultations: AdminConsultation[];
  catalog: AdminCatalog;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  const confirm = async (kind: "a" | "c", id: string) => {
    setBusy(id);
    const res = kind === "a" ? await setAppointmentStatusAction(id, "CONFIRMED") : await setConsultationStatusAction(id, "CONFIRMED");
    setBusy(null);
    toast(res.ok ? "Tasdiqlandi" : res.error, res.ok ? "success" : "error");
  };

  const empty = !appointments.length && !consultations.length;
  return (
    <section className="card flex min-w-0 flex-col p-5">
      <h2 className="font-semibold text-ink">Tasdiqlash kutilmoqda</h2>
      <p className="text-xs text-muted">Yangi qabullar va konsultatsiya soʻrovlari</p>
      {empty ? (
        <p className="mt-6 rounded-xl bg-success-50 px-4 py-6 text-center text-sm text-success-600">Hammasi koʻrib chiqilgan ✓</p>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {appointments.map((a) => (
            <li key={a.id} className="flex items-center gap-3 py-2.5">
              <Avatar src={a.doctor.photoUrl} name={a.doctor.name} className="size-9 rounded-lg text-xs" />
              <Link href={`/admin/appointments?id=${a.id}`} className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">{a.patientName}</p>
                <p className="truncate text-xs text-muted">
                  {shortDate(a.dateKey)} · {a.time} · {a.service.name}
                </p>
              </Link>
              <Button size="xs" variant="success" loading={busy === a.id} onClick={() => confirm("a", a.id)} aria-label="Tasdiqlash">
                <Check />
              </Button>
            </li>
          ))}
          {consultations.map((c) => (
            <li key={c.id} className="flex items-center gap-3 py-2.5">
              <span className="flex size-9 items-center justify-center rounded-lg bg-brand-50 text-brand-500">
                <Gift className="size-4" />
              </span>
              <Link href={`/admin/consultations?id=${c.id}`} className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">{c.name}</p>
                <p className="truncate text-xs text-muted">
                  Konsultatsiya · {shortDate(c.dateKey)}, {c.time} · {formatPhone(c.phone)}
                </p>
              </Link>
              <Button size="xs" variant="success" loading={busy === c.id} onClick={() => confirm("c", c.id)} aria-label="Tasdiqlash">
                <Check />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
