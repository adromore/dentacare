"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRightLeft, Ban, Check, CheckCheck, MessageSquareText, Phone } from "lucide-react";
import { convertConsultationAction, setConsultationStatusAction } from "@/app/admin/actions/consultations";
import type { AdminCatalog, AdminConsultation } from "@/server/admin-queries";
import { Button } from "@/components/ui/button";
import { EmptyState, StatusBadge } from "@/components/ui/misc";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import { formatPhone } from "@/lib/phone";
import { cn } from "@/lib/utils";
import { AppointmentForm } from "./appointment-form";
import { SOURCE_LABELS, STATUS_LABELS, shortDate } from "./labels";

type Status = "CONFIRMED" | "COMPLETED" | "CANCELLED";

export function ConsultationsList({
  rows,
  catalog,
  consultationServiceId,
}: {
  rows: AdminConsultation[];
  catalog: AdminCatalog;
  consultationServiceId: string | null;
}) {
  const toast = useToast();
  const highlight = useSearchParams().get("id");
  const [busy, setBusy] = useState<string | null>(null);
  const [converting, setConverting] = useState<AdminConsultation | null>(null);

  useEffect(() => {
    if (highlight) document.getElementById(`c-${highlight}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [highlight]);

  const change = async (c: AdminConsultation, status: Status) => {
    if (status === "CANCELLED" && !window.confirm("Soʻrovni bekor qilasizmi?")) return;
    setBusy(`${c.id}:${status}`);
    const res = await setConsultationStatusAction(c.id, status);
    setBusy(null);
    toast(res.ok ? `Holat: ${STATUS_LABELS[status]}` : res.error, res.ok ? "success" : "error");
  };

  if (!rows.length) return <EmptyState icon={<MessageSquareText />} title="Soʻrovlar topilmadi" />;

  return (
    <>
      <div className="grid gap-3 lg:grid-cols-2">
        {rows.map((c) => (
          <div key={c.id} id={`c-${c.id}`} className={cn("card p-4 transition-shadow", highlight === c.id && "ring-2 ring-brand-400")}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-semibold text-ink">{c.name}</p>
                <a href={`tel:${c.phone}`} className="inline-flex items-center gap-1 text-sm text-brand-600">
                  <Phone className="size-3.5" /> {formatPhone(c.phone)}
                </a>
              </div>
              <StatusBadge status={c.status} label={STATUS_LABELS[c.status]} />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-canvas p-3 text-sm">
              <div>
                <p className="text-xs text-muted">Qulay sana / vaqt</p>
                <p className="font-medium text-ink">
                  {shortDate(c.dateKey)}, {c.time}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted">Manba · yuborilgan</p>
                <p className="font-medium text-ink">
                  {SOURCE_LABELS[c.source]} · {new Date(c.createdAt).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent" })}
                </p>
              </div>
              {c.comment ? (
                <div className="col-span-2">
                  <p className="text-xs text-muted">Izoh</p>
                  <p className="text-ink">{c.comment}</p>
                </div>
              ) : null}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {c.appointmentId ? (
                <Link href={`/admin/appointments?id=${c.appointmentId}&range=all`} className="text-sm font-semibold text-brand-600 hover:underline">
                  Qabul yaratilgan → ochish
                </Link>
              ) : (
                <>
                  {c.status !== "CANCELLED" && c.status !== "COMPLETED" ? (
                    <Button size="sm" onClick={() => setConverting(c)}>
                      <ArrowRightLeft /> Qabulga aylantirish
                    </Button>
                  ) : null}
                  {c.status === "NEW" ? (
                    <Button size="sm" variant="success" loading={busy === `${c.id}:CONFIRMED`} onClick={() => change(c, "CONFIRMED")}>
                      <Check /> Tasdiqlash
                    </Button>
                  ) : null}
                  {c.status === "NEW" || c.status === "CONFIRMED" ? (
                    <>
                      <Button size="sm" variant="secondary" loading={busy === `${c.id}:COMPLETED`} onClick={() => change(c, "COMPLETED")}>
                        <CheckCheck /> Yakunlash
                      </Button>
                      <Button size="sm" variant="danger" loading={busy === `${c.id}:CANCELLED`} onClick={() => change(c, "CANCELLED")}>
                        <Ban /> Bekor
                      </Button>
                    </>
                  ) : null}
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      <Sheet open={Boolean(converting)} onClose={() => setConverting(null)} title="Qabulga aylantirish" size="lg">
        {converting ? (
          <AppointmentForm
            catalog={catalog}
            prefill={{
              patientName: converting.name,
              patientPhone: converting.phone,
              dateKey: converting.dateKey,
              time: converting.time,
              serviceId: consultationServiceId ?? undefined,
              comment: converting.comment ?? undefined,
            }}
            submitLabel="Qabul yaratish va tasdiqlash"
            onSubmit={(input) => convertConsultationAction(converting.id, input)}
            onDone={() => {
              toast("Qabul yaratildi va mijozga xabar yuborildi");
              setConverting(null);
            }}
          />
        ) : null}
      </Sheet>
    </>
  );
}
