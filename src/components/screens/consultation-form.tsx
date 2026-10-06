"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Clock, Gift } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useTelegram } from "@/components/telegram/telegram-provider";
import { Button, ButtonLink } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { ApiError, api } from "@/lib/api-client";
import { formatDateHuman } from "@/lib/format";
import { normalizePhone } from "@/lib/phone";
import { todayKey, addDays, weekdayOf } from "@/lib/time";
import { cn } from "@/lib/utils";
import { ContactFields, emptyContact, useContactPrefill, validateContact, type ContactErrors, type ContactValues } from "./contact-fields";
import { ReminderButton } from "./reminder-button";
import { SuccessScreen } from "./success-screen";
import { saveContact } from "./use-me";

type Options = { dates: string[]; date: string | null; times: string[] };

/** Free consultation request: name, phone, day, preferred time, comment. */
export function ConsultationForm({ base, variant = "page" }: { base: string; variant?: "page" | "embedded" }) {
  const { t } = useI18n();
  const { ready, haptic } = useTelegram();
  const toast = useToast();
  const [options, setOptions] = useState<Options | null>(null);
  const [dateKey, setDateKey] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [contact, setContact] = useState<ContactValues>(emptyContact);
  const [errors, setErrors] = useState<ContactErrors & { slot?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<{ id: string; dateKey: string; time: string } | null>(null);
  const [honeypot, setHoneypot] = useState("");

  useContactPrefill(setContact);

  useEffect(() => {
    if (!ready) return;
    const ctrl = new AbortController();
    api<Options>(`/api/consultation/options${dateKey ? `?date=${dateKey}` : ""}`, { signal: ctrl.signal })
      .then((res) => {
        setOptions(res);
        if (!dateKey && res.date) setDateKey(res.date);
        setTime((cur) => (cur && res.times.includes(cur) ? cur : null));
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [ready, dateKey]);

  const submit = async () => {
    const errs: ContactErrors & { slot?: string } = validateContact(contact, t);
    if (!dateKey || !time) errs.slot = t.booking.chooseTime;
    setErrors(errs);
    if (Object.keys(errs).length) return haptic("error");
    setSubmitting(true);
    try {
      const { consultation } = await api<{ consultation: { id: string; dateKey: string; time: string } }>("/api/consultations", {
        body: {
          name: contact.name,
          phone: contact.phone,
          dateKey,
          time,
          comment: contact.comment || null,
          consent: contact.consent,
          contactResponse: contact.contactResponse,
          website: honeypot,
        },
      });
      saveContact({ name: contact.name.trim(), phone: normalizePhone(contact.phone) ?? contact.phone, telegram: contact.telegram });
      haptic("success");
      setDone(consultation);
      if (variant === "page") window.scrollTo({ top: 0 });
    } catch (err) {
      haptic("error");
      const code = err instanceof ApiError ? err.code : "GENERIC";
      toast(t.booking.errors[code] ?? t.booking.errors.GENERIC, "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <SuccessScreen
        title={t.consultation.successTitle}
        text={t.consultation.successText}
        rows={[
          { label: t.booking.labels.date, value: formatDateHuman(done.dateKey, t), icon: <CalendarDays /> },
          { label: t.consultation.time, value: done.time, icon: <Clock /> },
        ]}
      >
        {variant === "page" ? (
          <>
            <ButtonLink href={`${base}/my`} size="lg" block>
              {t.booking.myAppointments}
            </ButtonLink>
            <ButtonLink href={base || "/"} variant="ghost" block>
              {t.booking.home}
            </ButtonLink>
          </>
        ) : null}
        <ReminderButton consultationId={done.id} />
      </SuccessScreen>
    );
  }

  const short = (d: string) => {
    const today = todayKey();
    if (d === today) return t.common.today;
    if (d === addDays(today, 1)) return t.common.tomorrow;
    return t.calendar.weekdaysShort[weekdayOf(d) - 1];
  };

  return (
    <div className="space-y-5">
      {variant === "page" ? (
        <div className="card flex items-start gap-3 bg-gradient-to-br from-brand-500 to-brand-700 p-4 text-white">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white/15">
            <Gift className="size-6" />
          </span>
          <p className="text-[15px] leading-snug text-white/90">{t.consultation.subtitle}</p>
        </div>
      ) : null}

      <div>
        <p className="mb-2 text-sm font-medium text-ink-soft">{t.consultation.date}</p>
        {options ? (
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
            {options.dates.slice(0, variant === "embedded" ? 7 : 8).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  haptic();
                  setDateKey(d);
                }}
                className={cn(
                  "flex flex-col items-center rounded-2xl border py-2 transition-colors",
                  d === dateKey ? "border-brand-500 bg-brand-500 text-white" : "border-line bg-white text-ink hover:border-brand-300",
                )}
              >
                <span className={cn("text-[11px]", d === dateKey ? "text-white/80" : "text-muted")}>{short(d)}</span>
                <span className="text-lg font-bold">{Number(d.slice(8))}</span>
                <span className={cn("text-[11px]", d === dateKey ? "text-white/80" : "text-muted")}>
                  {t.calendar.months[Number(d.slice(5, 7)) - 1].slice(0, 3)}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <Skeleton className="h-[72px]" />
        )}
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-ink-soft">{t.consultation.time}</p>
        {!options ? (
          <Skeleton className="h-24" />
        ) : options.times.length ? (
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {options.times.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => {
                  haptic();
                  setTime(v);
                  setErrors((e) => ({ ...e, slot: undefined }));
                }}
                className={cn(
                  "h-10 rounded-xl border text-sm font-semibold transition-colors",
                  v === time ? "border-brand-500 bg-brand-500 text-white" : "border-line bg-white text-ink hover:border-brand-300",
                )}
              >
                {v}
              </button>
            ))}
          </div>
        ) : (
          <p className="rounded-2xl bg-white px-4 py-4 text-center text-sm text-muted">{t.consultation.noTimes}</p>
        )}
        {errors.slot ? <p className="mt-1.5 text-sm text-danger-600">{errors.slot}</p> : null}
      </div>

      <ContactFields
        values={contact}
        onChange={(patch) => {
          setContact((v) => ({ ...v, ...patch }));
          setErrors((e) => ({ slot: e.slot }));
        }}
        errors={errors}
        showTelegram={false}
      />

      {/* Honeypot for bots */}
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        className="absolute -left-[9999px] h-0 w-0 opacity-0"
        aria-hidden
      />

      <Button size="lg" block loading={submitting} onClick={submit}>
        {t.consultation.submit}
      </Button>
    </div>
  );
}
