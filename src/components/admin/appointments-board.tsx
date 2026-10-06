"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { getAppointmentAction } from "@/app/admin/actions/appointments";
import type { AdminAppointment, AdminCatalog } from "@/server/admin-queries";
import { Button } from "@/components/ui/button";
import { Avatar, EmptyState, StatusBadge } from "@/components/ui/misc";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import { formatPhone } from "@/lib/phone";
import { cn } from "@/lib/utils";
import { AppointmentForm, type AppointmentPrefill } from "./appointment-form";
import { AppointmentSheet } from "./appointment-sheet";
import { SOURCE_LABELS, STATUS_LABELS, shortDate } from "./labels";

/** Opens appointments in a sheet; `?id=` in the URL opens one directly (links from Telegram). */
export function useAppointmentSheet() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();
  const [selected, setSelected] = useState<AdminAppointment | null>(null);
  const id = params.get("id");

  useEffect(() => {
    if (!id) return;
    getAppointmentAction(id).then((res) => (res.ok ? setSelected(res.data) : toast(res.error, "error")));
  }, [id, toast]);

  return {
    selected,
    open: (a: AdminAppointment) => setSelected(a),
    close: () => {
      setSelected(null);
      if (id) router.replace(pathname, { scroll: false });
    },
    update: (a: AdminAppointment) => setSelected(a),
  };
}

export function AppointmentsTable({
  rows,
  onOpen,
  showDate = true,
  emptyText = "Qabullar topilmadi",
}: {
  rows: AdminAppointment[];
  onOpen: (a: AdminAppointment) => void;
  showDate?: boolean;
  emptyText?: string;
}) {
  if (!rows.length) return <EmptyState title={emptyText} className="py-8" />;
  return (
    <>
      {/* Phones: cards */}
      <div className="space-y-2 md:hidden">
        {rows.map((a) => (
          <button key={a.id} onClick={() => onOpen(a)} className="card block w-full p-3.5 text-left">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold text-ink">
                {showDate ? `${shortDate(a.dateKey)} · ` : ""}
                {a.time}
              </p>
              <StatusBadge status={a.status} label={STATUS_LABELS[a.status]} />
            </div>
            <p className="mt-1 font-medium text-ink">{a.patientName}</p>
            <p className="text-sm text-muted">
              {a.service.name} · {a.doctor.name}
            </p>
          </button>
        ))}
      </div>
      {/* Larger screens: table */}
      <div className="card hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-xs tracking-wide text-muted uppercase">
            <tr>
              <th className="px-4 py-3 font-semibold">{showDate ? "Sana / vaqt" : "Vaqt"}</th>
              <th className="px-4 py-3 font-semibold">Mijoz</th>
              <th className="px-4 py-3 font-semibold">Telefon</th>
              <th className="px-4 py-3 font-semibold">Xizmat</th>
              <th className="px-4 py-3 font-semibold">Shifokor</th>
              <th className="hidden px-4 py-3 font-semibold xl:table-cell">Manba</th>
              <th className="px-4 py-3 font-semibold">Holat</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((a) => (
              <tr key={a.id} onClick={() => onOpen(a)} className="cursor-pointer transition-colors hover:bg-canvas">
                <td className="px-4 py-3 whitespace-nowrap">
                  {showDate ? <span className="text-muted">{shortDate(a.dateKey)} · </span> : null}
                  <span className="font-semibold text-ink">{a.time}</span>
                </td>
                <td className="px-4 py-3 font-medium text-ink">{a.patientName}</td>
                <td className="px-4 py-3 whitespace-nowrap text-ink-soft">{formatPhone(a.patientPhone)}</td>
                <td className="px-4 py-3 text-ink-soft">{a.service.name}</td>
                <td className="px-4 py-3">
                  <span className="flex items-center gap-2 whitespace-nowrap text-ink-soft">
                    <Avatar src={a.doctor.photoUrl} name={a.doctor.name} className="size-7 rounded-lg text-[10px]" />
                    {a.doctor.name.replace(/^Dr\.\s*/, "")}
                  </span>
                </td>
                <td className="hidden px-4 py-3 text-muted xl:table-cell">{SOURCE_LABELS[a.source]}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={a.status} label={STATUS_LABELS[a.status]} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** Table + detail sheet + "new appointment" sheet. */
export function AppointmentsBoard({
  rows,
  catalog,
  showDate = true,
  emptyText,
  createButton = true,
}: {
  rows: AdminAppointment[];
  catalog: AdminCatalog;
  showDate?: boolean;
  emptyText?: string;
  createButton?: boolean;
}) {
  const sheet = useAppointmentSheet();
  return (
    <>
      {createButton ? <NewAppointmentButton catalog={catalog} className="mb-4 sm:hidden" block /> : null}
      <AppointmentsTable rows={rows} onOpen={sheet.open} showDate={showDate} emptyText={emptyText} />
      <AppointmentSheet appointment={sheet.selected} catalog={catalog} onClose={sheet.close} onChanged={sheet.update} />
    </>
  );
}

export function NewAppointmentButton({
  catalog,
  prefill,
  label = "Yangi qabul",
  className,
  block,
  onCreated,
}: {
  catalog: AdminCatalog;
  prefill?: AppointmentPrefill;
  label?: string;
  className?: string;
  block?: boolean;
  onCreated?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const toast = useToast();
  return (
    <>
      <Button className={cn(className)} block={block} onClick={() => setOpen(true)}>
        <Plus /> {label}
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Yangi qabul" size="lg">
        {open ? (
          <AppointmentForm
            catalog={catalog}
            prefill={prefill}
            submitLabel="Qabulni yaratish"
            onDone={() => {
              toast("Qabul yaratildi");
              setOpen(false);
              onCreated?.();
            }}
          />
        ) : null}
      </Sheet>
    </>
  );
}
