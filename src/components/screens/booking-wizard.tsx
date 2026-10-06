"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Clock, Hash, Stethoscope, UserRound, Users } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useTelegram } from "@/components/telegram/telegram-provider";
import { ScreenHeader } from "@/components/layout/screen-header";
import { Button, ButtonLink } from "@/components/ui/button";
import { MonthCalendar } from "@/components/ui/calendar";
import { TimeSlots } from "@/components/ui/time-slots";
import { Avatar, Img, Rating } from "@/components/ui/misc";
import { Skeleton, Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { ApiError, api } from "@/lib/api-client";
import { formatDateHuman } from "@/lib/format";
import { normalizePhone } from "@/lib/phone";
import { monthKeyOf, todayKey, addDays } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { AppointmentDTO, DoctorDTO, ServiceDTO } from "@/server/queries";
import { ContactFields, emptyContact, useContactPrefill, validateContact, type ContactErrors, type ContactValues } from "./contact-fields";
import { ReminderButton } from "./reminder-button";
import { SuccessScreen } from "./success-screen";
import { saveContact } from "./use-me";

type Step = "service" | "doctor" | "datetime" | "details" | "review" | "done";
const FLOW: Step[] = ["service", "doctor", "datetime", "details", "review"];
const RESCHEDULE_FLOW: Step[] = ["datetime", "review"];
const ANY = "any";
const NO_DAYS = new Set<string>();

type Reschedule = AppointmentDTO & { serviceId: string; doctorId: string };

export function BookingWizard({
  services,
  doctors,
  base,
  initial,
  stickyTop = "top-0",
}: {
  services: ServiceDTO[];
  doctors: DoctorDTO[];
  base: string;
  initial: { serviceSlug?: string; doctorId?: string; rescheduleId?: string };
  /** Offset of the sticky step header (below the web site header). */
  stickyTop?: string;
}) {
  const { t } = useI18n();
  const { ready, haptic } = useTelegram();
  const router = useRouter();
  const toast = useToast();
  const home = base || "/";

  const preService = services.find((s) => s.slug === initial.serviceSlug) ?? null;
  const preDoctor = doctors.find((d) => d.id === initial.doctorId) ?? null;
  const doctorFits = preDoctor && (!preService || preDoctor.serviceIds.includes(preService.id));

  const [serviceId, setServiceId] = useState<string | null>(preService?.id ?? null);
  const [doctorId, setDoctorId] = useState<string | null>(doctorFits ? preDoctor.id : null);
  const [step, setStep] = useState<Step>(initial.rescheduleId ? "datetime" : preService ? (doctorFits ? "datetime" : "doctor") : "service");
  const [reschedule, setReschedule] = useState<Reschedule | null>(null);

  const [monthKey, setMonthKey] = useState(monthKeyOf(todayKey()));
  // Fetched data is stored with the request key it belongs to; anything else counts as "loading".
  const [days, setDays] = useState<{ key: string; available: Set<string>; nearest: string | null } | null>(null);
  const [dateKey, setDateKey] = useState<string | null>(null);
  const [slotData, setSlotData] = useState<{ key: string; times: string[] } | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  const [contact, setContact] = useState<ContactValues>(emptyContact);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<AppointmentDTO | null>(null);

  useContactPrefill(setContact);

  // Reschedule mode: load the appointment being moved.
  useEffect(() => {
    if (!initial.rescheduleId || !ready) return;
    api<{ appointment: Reschedule }>(`/api/appointments/${initial.rescheduleId}`)
      .then(({ appointment }) => {
        setReschedule(appointment);
        setServiceId(appointment.serviceId);
        setDoctorId(appointment.doctorId);
        setMonthKey(monthKeyOf(appointment.dateKey));
      })
      .catch(() => {
        toast(t.booking.errors.NOT_FOUND, "error");
        router.replace(`${base}/my`);
      });
  }, [initial.rescheduleId, ready, base, router, toast, t]);

  const flow = initial.rescheduleId ? RESCHEDULE_FLOW : FLOW;
  const stepIndex = Math.max(0, flow.indexOf(step));
  const service = services.find((s) => s.id === serviceId) ?? null;
  const doctor = doctorId && doctorId !== ANY ? (doctors.find((d) => d.id === doctorId) ?? null) : null;

  const visibleServices = useMemo(
    () => (preDoctor && !preService ? services.filter((s) => preDoctor.serviceIds.includes(s.id)) : services),
    [services, preDoctor, preService],
  );
  const visibleDoctors = useMemo(() => doctors.filter((d) => serviceId && d.serviceIds.includes(serviceId)), [doctors, serviceId]);

  const query = useCallback(
    (extra: Record<string, string>) =>
      new URLSearchParams({
        serviceId: serviceId ?? "",
        doctorId: doctorId ?? ANY,
        ...(initial.rescheduleId ? { exclude: initial.rescheduleId } : {}),
        ...extra,
      }).toString(),
    [serviceId, doctorId, initial.rescheduleId],
  );

  const daysKey = `${query({ month: monthKey })}#${version}`;
  const loadingDays = days?.key !== daysKey;
  const available = !loadingDays && days ? days.available : NO_DAYS;
  const nearest = !loadingDays && days ? days.nearest : null;
  const slotsKey = dateKey ? `${query({ date: dateKey })}#${version}` : null;
  const slots = slotData && slotData.key === slotsKey ? slotData.times : null;

  // Available days for the visible month.
  const autoJumped = useRef(false);
  useEffect(() => {
    if (step !== "datetime" || !serviceId || !doctorId || !ready) return;
    const ctrl = new AbortController();
    api<{ available: string[]; nearest: string | null }>(`/api/availability?${daysKey.split("#")[0]}`, { signal: ctrl.signal })
      .then((res) => {
        const set = new Set(res.available);
        setDays({ key: daysKey, available: set, nearest: res.nearest });
        setDateKey((current) => (current && set.has(current) ? current : (res.available[0] ?? null)));
        if (!res.available.length && res.nearest && !autoJumped.current) {
          autoJumped.current = true;
          setMonthKey(monthKeyOf(res.nearest));
        }
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [step, serviceId, doctorId, ready, daysKey]);

  // Free times for the selected day.
  useEffect(() => {
    if (step !== "datetime" || !slotsKey || !serviceId || !doctorId || !ready) return;
    const ctrl = new AbortController();
    api<{ slots: { time: string }[] }>(`/api/slots?${slotsKey.split("#")[0]}`, { signal: ctrl.signal })
      .then((res) => {
        const times = res.slots.map((s) => s.time);
        setSlotData({ key: slotsKey, times });
        setTime((current) => (current && times.includes(current) ? current : null));
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [step, slotsKey, serviceId, doctorId, ready]);

  const go = (next: Step) => {
    haptic();
    setStep(next);
    window.scrollTo({ top: 0 });
  };

  const back = () => {
    if (step === "done" || stepIndex === 0) return router.push(initial.rescheduleId ? `${base}/my` : home);
    go(flow[stepIndex - 1]);
  };

  const chooseService = (id: string) => {
    setServiceId(id);
    autoJumped.current = false;
    setTime(null);
    // Keep a pre-chosen doctor if they provide this service.
    if (doctorId && doctorId !== ANY && doctors.find((d) => d.id === doctorId)?.serviceIds.includes(id)) go("datetime");
    else {
      setDoctorId(null);
      go("doctor");
    }
  };

  const chooseDoctor = (id: string) => {
    setDoctorId(id);
    autoJumped.current = false;
    setTime(null);
    go("datetime");
  };

  const continueFromDetails = () => {
    const errs = validateContact(contact, t);
    setErrors(errs);
    if (Object.keys(errs).length) return haptic("error");
    go("review");
  };

  const submit = async () => {
    if (!serviceId || !dateKey || !time) return;
    setSubmitting(true);
    try {
      let appointment: AppointmentDTO;
      if (initial.rescheduleId) {
        ({ appointment } = await api<{ appointment: AppointmentDTO }>(`/api/appointments/${initial.rescheduleId}/reschedule`, {
          body: { dateKey, time },
        }));
      } else {
        ({ appointment } = await api<{ appointment: AppointmentDTO }>("/api/appointments", {
          body: {
            serviceId,
            doctorId: doctorId === ANY ? null : doctorId,
            dateKey,
            time,
            name: contact.name,
            phone: contact.phone,
            telegramUsername: contact.telegram.replace(/^@/, "") || null,
            comment: contact.comment || null,
            consent: contact.consent,
            contactResponse: contact.contactResponse,
          },
        }));
        saveContact({ name: contact.name.trim(), phone: normalizePhone(contact.phone) ?? contact.phone, telegram: contact.telegram });
      }
      haptic("success");
      setResult(appointment);
      go("done");
      router.refresh();
    } catch (err) {
      haptic("error");
      const code = err instanceof ApiError ? err.code : "GENERIC";
      toast(t.booking.errors[code] ?? t.booking.errors.GENERIC, "error");
      if (code === "SLOT_TAKEN") {
        setTime(null);
        setVersion((v) => v + 1); // reload days and times
        go("datetime");
      }
      if (["NAME_REQUIRED", "INVALID_PHONE", "CONSENT_REQUIRED"].includes(code)) go("details");
    } finally {
      setSubmitting(false);
    }
  };

  // ── Success ───────────────────────────────────────────
  if (step === "done" && result) {
    return (
      <div className="px-4 pt-6 pb-10">
        <SuccessScreen
          title={initial.rescheduleId ? t.booking.rescheduledTitle : t.booking.successTitle}
          text={result.status === "CONFIRMED" ? t.booking.successConfirmed : t.booking.successPending}
          rows={[
            { label: t.booking.labels.doctor, value: result.doctor.name, icon: <UserRound /> },
            { label: t.booking.labels.service, value: result.service.name, icon: <Stethoscope /> },
            { label: t.booking.labels.date, value: formatDateHuman(result.dateKey, t), icon: <CalendarDays /> },
            { label: t.booking.labels.time, value: result.time, icon: <Clock /> },
            { label: t.booking.labels.code, value: result.code, icon: <Hash /> },
          ]}
        >
          <ButtonLink href={`${base}/my`} size="lg" block>
            {t.booking.myAppointments}
          </ButtonLink>
          <ButtonLink href={home} size="md" variant="ghost" block>
            {t.booking.home}
          </ButtonLink>
          <ReminderButton appointmentId={result.id} />
        </SuccessScreen>
      </div>
    );
  }

  const title = initial.rescheduleId ? t.booking.rescheduleTitle : t.booking.title;
  const footer =
    step === "datetime"
      ? { label: t.common.continue, disabled: !time, onClick: () => go(initial.rescheduleId ? "review" : "details") }
      : step === "details"
        ? { label: t.common.continue, disabled: false, onClick: continueFromDetails }
        : step === "review"
          ? { label: t.booking.confirmBtn, disabled: submitting, onClick: submit }
          : null;

  return (
    <div className="flex min-h-[calc(100dvh-4rem)] flex-col">
      <div className={cn("sticky z-20 bg-canvas/95 px-4 pt-2 pb-3 backdrop-blur", stickyTop)}>
        <ScreenHeader title={title} onBack={back} />
        <div className="mt-1 flex items-center gap-3">
          <div className="flex flex-1 gap-1.5">
            {flow.map((s, i) => (
              <div key={s} className={cn("h-1.5 flex-1 rounded-full transition-colors", i <= stepIndex ? "bg-brand-500" : "bg-brand-100")} />
            ))}
          </div>
          <span className="text-xs font-medium whitespace-nowrap text-muted">{t.booking.stepOf(stepIndex + 1, flow.length)}</span>
        </div>
      </div>

      <div className="flex-1 animate-fade-up px-4 pt-2 pb-6" key={step}>
        {step === "service" ? (
          <StepServices services={visibleServices} selected={serviceId} onSelect={chooseService} />
        ) : step === "doctor" ? (
          <StepDoctors doctors={visibleDoctors} selected={doctorId} onSelect={chooseDoctor} />
        ) : step === "datetime" ? (
          <div className="space-y-4">
            {initial.rescheduleId && !reschedule ? (
              <Skeleton className="h-20" />
            ) : (
              <SelectionSummary service={service} doctor={doctor} anyDoctor={doctorId === ANY} />
            )}
            <div className="card p-4">
              <p className="mb-3 font-semibold text-ink">{t.booking.chooseDate}</p>
              <MonthCalendar
                monthKey={monthKey}
                onMonthChange={setMonthKey}
                selected={dateKey}
                onSelect={(d) => {
                  haptic();
                  setDateKey(d);
                }}
                available={available}
                loading={loadingDays}
                minMonth={monthKeyOf(todayKey())}
                maxMonth={monthKeyOf(addDays(todayKey(), 180))}
              />
            </div>
            <div className="card p-4">
              <p className="mb-3 font-semibold text-ink">
                {t.booking.chooseTime}
                {dateKey ? <span className="ml-1.5 font-normal text-muted">· {formatDateHuman(dateKey, t)}</span> : null}
              </p>
              {!dateKey && !loadingDays ? (
                <NoSlots
                  text={t.booking.noDatesInMonth}
                  nearest={nearest}
                  onJump={(d) => {
                    setMonthKey(monthKeyOf(d));
                    setDateKey(d);
                  }}
                />
              ) : slots === null ? (
                <div className="flex justify-center py-6 text-brand-500">
                  <Spinner />
                </div>
              ) : slots.length ? (
                <TimeSlots
                  times={slots}
                  selected={time}
                  onSelect={(v) => {
                    haptic();
                    setTime(v);
                  }}
                />
              ) : (
                <NoSlots text={t.booking.noSlots} />
              )}
            </div>
          </div>
        ) : step === "details" ? (
          <div className="card p-4">
            <p className="mb-4 font-semibold text-ink">{t.booking.yourDetails}</p>
            <ContactFields
              values={contact}
              onChange={(patch) => {
                setContact((v) => ({ ...v, ...patch }));
                setErrors({});
              }}
              errors={errors}
            />
          </div>
        ) : step === "review" ? (
          <ReviewCard
            service={service}
            doctor={doctor}
            anyDoctor={doctorId === ANY}
            dateKey={dateKey}
            time={time}
            contact={initial.rescheduleId ? null : contact}
          />
        ) : null}
      </div>

      {footer ? (
        <div className="pb-safe sticky bottom-0 z-20 border-t border-line bg-white/95 px-4 pt-3 backdrop-blur">
          <div className="pb-3">
            <Button size="lg" block disabled={footer.disabled} loading={step === "review" && submitting} onClick={footer.onClick}>
              {footer.label}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function StepServices({ services, selected, onSelect }: { services: ServiceDTO[]; selected: string | null; onSelect: (id: string) => void }) {
  const { t } = useI18n();
  return (
    <div>
      <p className="mb-3 font-semibold text-ink">{t.booking.chooseService}</p>
      <div className="space-y-2.5">
        {services.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => onSelect(s.id)}
            className={cn(
              "card flex w-full items-center gap-3 p-3 text-left ring-2 transition",
              selected === s.id ? "ring-brand-500" : "ring-transparent hover:ring-brand-200",
            )}
          >
            <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-brand-50 p-1.5">
              {s.imageUrl ? <Img src={s.imageUrl} alt="" className="size-full object-contain" /> : null}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-ink">{s.name}</span>
              <span className="block truncate text-xs text-muted">{s.shortDescription}</span>
            </span>
            <span className="shrink-0 text-right">
              <span className="block text-sm font-bold text-brand-600">{s.priceLabel}</span>
              <span className="block text-xs text-muted">{t.common.minutes(s.durationMin)}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function StepDoctors({ doctors, selected, onSelect }: { doctors: DoctorDTO[]; selected: string | null; onSelect: (id: string) => void }) {
  const { t } = useI18n();
  const option = (active: boolean) =>
    cn("card flex w-full items-center gap-3 p-3 text-left ring-2 transition", active ? "ring-brand-500" : "ring-transparent hover:ring-brand-200");
  return (
    <div>
      <p className="mb-3 font-semibold text-ink">{t.booking.chooseDoctor}</p>
      <div className="space-y-2.5">
        {doctors.length > 1 ? (
          <button type="button" onClick={() => onSelect(ANY)} className={option(selected === ANY)}>
            <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
              <Users className="size-7" />
            </span>
            <span>
              <span className="block font-semibold text-ink">{t.booking.anyDoctor}</span>
              <span className="block text-sm text-muted">{t.booking.anyDoctorHint}</span>
            </span>
          </button>
        ) : null}
        {doctors.map((d) => (
          <button key={d.id} type="button" onClick={() => onSelect(d.id)} className={option(selected === d.id)}>
            <Avatar src={d.photoUrl} name={d.name} className="size-16" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold text-ink">{d.name}</span>
              <span className="block text-sm font-medium text-brand-600">{d.specialty}</span>
              <span className="mt-0.5 flex flex-wrap items-center gap-x-3">
                <Rating value={d.rating} className="text-xs" />
                <span className="text-xs text-muted">{t.common.yearsExp(d.experienceYears)}</span>
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function SelectionSummary({ service, doctor, anyDoctor }: { service: ServiceDTO | null; doctor: DoctorDTO | null; anyDoctor: boolean }) {
  const { t } = useI18n();
  if (!service) return null;
  return (
    <div className="card flex items-center gap-3 p-3">
      {doctor ? (
        <Avatar src={doctor.photoUrl} name={doctor.name} className="size-12 rounded-xl" />
      ) : (
        <span className="flex size-12 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
          <Users className="size-6" />
        </span>
      )}
      <div className="min-w-0">
        <p className="truncate font-semibold text-ink">{doctor?.name ?? (anyDoctor ? t.booking.anyDoctor : "")}</p>
        <p className="truncate text-sm text-muted">
          {service.name} · {t.common.minutes(service.durationMin)}
        </p>
      </div>
    </div>
  );
}

function NoSlots({ text, nearest, onJump }: { text: string; nearest?: string | null; onJump?: (d: string) => void }) {
  const { t } = useI18n();
  return (
    <div className="rounded-2xl bg-canvas px-4 py-5 text-center">
      <p className="text-sm text-muted">{text}</p>
      {nearest && onJump ? (
        <Button variant="secondary" size="sm" className="mt-3" onClick={() => onJump(nearest)}>
          {t.booking.nearestDate}: {formatDateHuman(nearest, t)}
        </Button>
      ) : null}
    </div>
  );
}

function ReviewCard({
  service,
  doctor,
  anyDoctor,
  dateKey,
  time,
  contact,
}: {
  service: ServiceDTO | null;
  doctor: DoctorDTO | null;
  anyDoctor: boolean;
  dateKey: string | null;
  time: string | null;
  contact: ContactValues | null;
}) {
  const { t } = useI18n();
  const rows: [string, string][] = [
    [t.booking.labels.service, service?.name ?? ""],
    [t.booking.labels.doctor, doctor?.name ?? (anyDoctor ? t.booking.anyDoctor : "")],
    [t.booking.labels.date, dateKey ? formatDateHuman(dateKey, t) : ""],
    [t.booking.labels.time, time ?? ""],
    [t.booking.labels.price, service?.priceLabel ?? ""],
    ...(contact
      ? ([
          [t.booking.labels.patient, contact.name],
          [t.booking.labels.phone, contact.phone],
        ] as [string, string][])
      : []),
  ];
  return (
    <div>
      <p className="mb-3 font-semibold text-ink">{t.booking.review}</p>
      {service?.imageUrl ? (
        <div className="card mb-3 flex items-center gap-3 p-3">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-50 p-1.5">
            <Img src={service.imageUrl} alt="" className="size-full object-contain" />
          </span>
          <div>
            <p className="font-semibold text-ink">{service.name}</p>
            <p className="text-sm text-muted">{service.shortDescription}</p>
          </div>
        </div>
      ) : null}
      <div className="card divide-y divide-line">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-4 px-4 py-3">
            <span className="text-sm text-muted">{label}</span>
            <span className="text-right font-semibold text-ink">{value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
