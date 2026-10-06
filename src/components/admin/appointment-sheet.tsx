"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Ban, Check, CheckCheck, Pencil, UserX } from "lucide-react";
import { setAppointmentStatusAction, updateAppointmentAction } from "@/app/admin/actions/appointments";
import type { AdminAppointment, AdminCatalog } from "@/server/admin-queries";
import { Button } from "@/components/ui/button";
import { Avatar, StatusBadge } from "@/components/ui/misc";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import { formatPhone } from "@/lib/phone";
import { AppointmentForm } from "./appointment-form";
import { SOURCE_LABELS, STATUS_LABELS, shortDate } from "./labels";

type Status = "NEW" | "CONFIRMED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";

export function AppointmentSheet({
  appointment,
  catalog,
  onClose,
  onChanged,
}: {
  appointment: AdminAppointment | null;
  catalog: AdminCatalog;
  onClose: () => void;
  onChanged: (a: AdminAppointment) => void;
}) {
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState<Status | null>(null);

  const close = () => {
    setEditing(false);
    onClose();
  };

  const changeStatus = async (status: Status) => {
    if (!appointment) return;
    if (status === "CANCELLED" && !window.confirm("Qabulni bekor qilasizmi? Mijozga xabar yuboriladi.")) return;
    setBusy(status);
    const res = await setAppointmentStatusAction(appointment.id, status);
    setBusy(null);
    if (res.ok) {
      toast(`Holat: ${STATUS_LABELS[status]}`);
      onChanged(res.data);
    } else toast(res.error, "error");
  };

  const a = appointment;
  return (
    <Sheet open={Boolean(a)} onClose={close} title={editing ? "Qabulni tahrirlash" : "Qabul tafsiloti"} size="lg">
      {a && editing ? (
        <AppointmentForm
          catalog={catalog}
          initial={a}
          onSubmit={(input) => updateAppointmentAction(a.id, input)}
          onDone={(updated) => {
            toast("Saqlandi");
            setEditing(false);
            onChanged(updated as AdminAppointment);
          }}
        />
      ) : a ? (
        <div className="space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xl font-bold text-ink">{a.patientName}</p>
              <a href={`tel:${a.patientPhone}`} className="text-sm text-brand-600">
                {formatPhone(a.patientPhone)}
              </a>
              {a.telegramUsername ? (
                <a href={`https://t.me/${a.telegramUsername}`} target="_blank" rel="noreferrer" className="ml-2 text-sm text-brand-600">
                  @{a.telegramUsername}
                </a>
              ) : null}
            </div>
            <StatusBadge status={a.status} label={STATUS_LABELS[a.status]} />
          </div>

          <div className="grid gap-3 rounded-2xl bg-canvas p-4 sm:grid-cols-2">
            <Info label="Sana va vaqt" value={`${shortDate(a.dateKey)} · ${a.time}–${a.endTime}`} />
            <Info label="Xizmat" value={`${a.service.name} (${a.service.durationMin} daq)`} />
            <Info
              label="Shifokor"
              value={
                <span className="flex items-center gap-2">
                  <Avatar src={a.doctor.photoUrl} name={a.doctor.name} className="size-6 rounded-md text-[10px]" />
                  {a.doctor.name}
                </span>
              }
            />
            <Info label="Manba · kod" value={`${SOURCE_LABELS[a.source]} · ${a.code}`} />
            {a.comment ? <Info label="Mijoz izohi" value={a.comment} wide /> : null}
            {a.adminNote ? <Info label="Admin izohi" value={a.adminNote} wide /> : null}
            {a.status === "CANCELLED" && a.cancelledBy ? (
              <Info label="Bekor qilgan" value={a.cancelledBy === "CLIENT" ? "Mijoz" : "Klinika"} wide />
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            {a.status === "NEW" ? (
              <Button variant="success" loading={busy === "CONFIRMED"} onClick={() => changeStatus("CONFIRMED")}>
                <Check /> Tasdiqlash
              </Button>
            ) : null}
            {a.status === "CONFIRMED" || a.status === "NEW" ? (
              <>
                <Button variant="secondary" loading={busy === "COMPLETED"} onClick={() => changeStatus("COMPLETED")}>
                  <CheckCheck /> Yakunlash
                </Button>
                <Button variant="outline" loading={busy === "NO_SHOW"} onClick={() => changeStatus("NO_SHOW")}>
                  <UserX /> Kelmadi
                </Button>
                <Button variant="danger" loading={busy === "CANCELLED"} onClick={() => changeStatus("CANCELLED")}>
                  <Ban /> Bekor qilish
                </Button>
              </>
            ) : null}
            <Button variant="outline" onClick={() => setEditing(true)}>
              <Pencil /> Tahrirlash / koʻchirish
            </Button>
          </div>
          <Link href={`/admin/clients/${a.clientId}`} className="inline-block text-sm font-semibold text-brand-600 hover:underline">
            Mijoz kartasini ochish →
          </Link>
        </div>
      ) : null}
    </Sheet>
  );
}

function Info({ label, value, wide }: { label: string; value: ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <p className="text-xs text-muted">{label}</p>
      <div className="font-medium text-ink">{value}</div>
    </div>
  );
}
