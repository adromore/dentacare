"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarDays, CalendarPlus, Gift, LogIn } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useTelegram } from "@/components/telegram/telegram-provider";
import { ScreenHeader } from "@/components/layout/screen-header";
import { Button, ButtonLink } from "@/components/ui/button";
import { Avatar, EmptyState, StatusBadge } from "@/components/ui/misc";
import { Sheet } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { ApiError, api } from "@/lib/api-client";
import { formatDateHuman } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AppointmentDTO, ConsultationDTO } from "@/server/queries";

type Data = {
  appointments: AppointmentDTO[];
  consultations: ConsultationDTO[];
  loggedIn: boolean;
  via: "miniapp" | "web";
  cutoffHours: number;
};

export function MyAppointments({ base, showHeader = true }: { base: string; showHeader?: boolean }) {
  const { t } = useI18n();
  const { ready, haptic } = useTelegram();
  const toast = useToast();
  const [data, setData] = useState<Data | null>(null);
  const [tab, setTab] = useState<"active" | "past">("active");
  const [cancelling, setCancelling] = useState<AppointmentDTO | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api<Data>("/api/me/appointments")
      .then(setData)
      .catch(() => setData({ appointments: [], consultations: [], loggedIn: false, via: "web", cutoffHours: 3 }));
  }, []);

  useEffect(() => {
    if (ready) load();
  }, [ready, load]);

  const confirmCancel = async () => {
    if (!cancelling) return;
    setBusy(true);
    try {
      await api(`/api/appointments/${cancelling.id}/cancel`, { method: "POST" });
      haptic("success");
      toast(t.my.cancelled);
      setCancelling(null);
      load();
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "GENERIC";
      toast(t.booking.errors[code] ?? t.booking.errors.GENERIC, "error");
    } finally {
      setBusy(false);
    }
  };

  const active = data?.appointments.filter((a) => !a.isPast) ?? [];
  const past = [...(data?.appointments.filter((a) => a.isPast) ?? [])].reverse();
  const activeConsultations = data?.consultations.filter((c) => !c.isPast) ?? [];

  return (
    <div className="px-4 pt-2 pb-6">
      {showHeader ? <ScreenHeader title={t.my.title} /> : null}

      {data && data.via === "web" && !data.loggedIn ? (
        <div className="card mt-2 flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <p className="flex-1 text-sm text-ink-soft">
            {data.appointments.length || data.consultations.length ? `${t.my.deviceOnly}. ` : ""}
            {t.my.loginHint}
          </p>
          <ButtonLink href={`/login?next=${encodeURIComponent(`${base}/my`)}`} size="sm" variant="secondary">
            <LogIn /> {t.profile.login}
          </ButtonLink>
        </div>
      ) : null}

      <div className="mt-3 grid grid-cols-2 rounded-2xl bg-white p-1 shadow-card">
        {(["active", "past"] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn(
              "h-10 rounded-xl text-sm font-semibold transition-colors",
              tab === key ? "bg-brand-500 text-white" : "text-muted hover:text-ink",
            )}
          >
            {key === "active" ? t.my.active : t.my.past}
            {data ? <span className="ml-1 opacity-70">({key === "active" ? active.length + activeConsultations.length : past.length})</span> : null}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-3">
        {!data ? (
          <>
            <Skeleton className="h-40" />
            <Skeleton className="h-40" />
          </>
        ) : tab === "active" ? (
          active.length || activeConsultations.length ? (
            <>
              {active.map((a) => (
                <AppointmentCard key={a.id} appt={a} base={base} cutoffHours={data.cutoffHours} onCancel={() => setCancelling(a)} />
              ))}
              {activeConsultations.length ? (
                <div className="pt-2">
                  <p className="mb-2 text-sm font-semibold text-ink-soft">{t.my.consultations}</p>
                  <div className="space-y-2.5">
                    {activeConsultations.map((c) => (
                      <div key={c.id} className="card flex items-center gap-3 p-4">
                        <span className="flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
                          <Gift className="size-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-ink">{t.my.consultation}</p>
                          <p className="text-sm text-muted">
                            {formatDateHuman(c.dateKey, t)} · {t.my.preferredTime}: {c.time}
                          </p>
                        </div>
                        <StatusBadge status={c.status} label={t.status[c.status]} />
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </>
          ) : (
            <EmptyState
              icon={<CalendarPlus />}
              title={t.my.emptyActive}
              action={
                <ButtonLink href={`${base}/booking`} size="md">
                  {t.my.bookNow}
                </ButtonLink>
              }
            />
          )
        ) : past.length ? (
          past.map((a) => <AppointmentCard key={a.id} appt={a} base={base} cutoffHours={data.cutoffHours} />)
        ) : (
          <EmptyState icon={<CalendarDays />} title={t.my.emptyPast} />
        )}
      </div>

      <Sheet
        open={Boolean(cancelling)}
        onClose={() => setCancelling(null)}
        title={t.my.cancelTitle}
        size="sm"
        footer={
          <div className="flex gap-3">
            <Button variant="outline" block onClick={() => setCancelling(null)}>
              {t.common.no}
            </Button>
            <Button variant="danger" block loading={busy} onClick={confirmCancel}>
              {t.my.cancelYes}
            </Button>
          </div>
        }
      >
        {cancelling ? (
          <p className="text-[15px] text-ink-soft">
            <b className="text-ink">{cancelling.service.name}</b> — {formatDateHuman(cancelling.dateKey, t)}, {cancelling.time}.{" "}
            {t.my.cancelText}
          </p>
        ) : null}
      </Sheet>
    </div>
  );
}

function AppointmentCard({
  appt,
  base,
  cutoffHours,
  onCancel,
}: {
  appt: AppointmentDTO;
  base: string;
  cutoffHours: number;
  onCancel?: () => void;
}) {
  const { t } = useI18n();
  const active = !appt.isPast;
  return (
    <div className="card animate-fade-up p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-[15px] font-semibold text-ink">
          <CalendarDays className="size-[18px] text-brand-500" />
          <span>
            {formatDateHuman(appt.dateKey, t)} · {appt.time}
          </span>
        </div>
        <StatusBadge status={appt.status} label={t.status[appt.status]} />
      </div>
      <div className="mt-3 flex items-center gap-3">
        <Avatar src={appt.doctor.photoUrl} name={appt.doctor.name} className="size-12 rounded-xl" />
        <div className="min-w-0">
          <p className="truncate font-semibold text-ink">{appt.service.name}</p>
          <p className="truncate text-sm text-muted">
            {appt.doctor.name} · {appt.doctor.specialty}
          </p>
        </div>
      </div>
      <p className="mt-2 text-xs text-muted">
        {t.booking.labels.code}: {appt.code}
      </p>
      {active ? (
        appt.canModify ? (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <ButtonLink href={`${base}/booking?reschedule=${appt.id}`} variant="secondary" size="sm">
              {t.my.reschedule}
            </ButtonLink>
            <Button variant="danger" size="sm" onClick={onCancel}>
              {t.my.cancel}
            </Button>
          </div>
        ) : (
          <p className="mt-3 rounded-xl bg-warning-50 px-3 py-2 text-xs text-warning-600">{t.my.tooLate(cutoffHours)}</p>
        )
      ) : (
        <ButtonLink
          href={`${base}/booking?service=${appt.service.slug}&doctor=${appt.doctor.id}`}
          variant="secondary"
          size="sm"
          className="mt-3"
        >
          {t.my.rebook}
        </ButtonLink>
      )}
    </div>
  );
}
