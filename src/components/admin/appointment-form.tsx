"use client";

import { useEffect, useMemo, useState } from "react";
import { createAppointmentAction, findClientByPhoneAction, type AppointmentFormInput } from "@/app/admin/actions/appointments";
import type { ActionResult } from "@/app/admin/actions/common";
import type { AdminAppointment, AdminCatalog } from "@/server/admin-queries";
import { Button } from "@/components/ui/button";
import { Field, Input, PhoneInput, Select, Switch, Textarea } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { formatPhone } from "@/lib/phone";
import { todayKey } from "@/lib/time";
import { cn } from "@/lib/utils";
import { STATUS_LABELS } from "./labels";

export type AppointmentPrefill = Partial<{
  patientName: string;
  patientPhone: string;
  serviceId: string;
  doctorId: string;
  dateKey: string;
  time: string;
  comment: string;
}>;

export function AppointmentForm({
  catalog,
  initial,
  prefill,
  onSubmit,
  onDone,
  submitLabel = "Saqlash",
}: {
  catalog: AdminCatalog;
  /** Editing an existing appointment */
  initial?: AdminAppointment;
  prefill?: AppointmentPrefill;
  onSubmit?: (input: AppointmentFormInput) => Promise<ActionResult<unknown>>;
  onDone: (result: unknown) => void;
  submitLabel?: string;
}) {
  const [values, setValues] = useState<AppointmentFormInput>(() => ({
    patientName: initial?.patientName ?? prefill?.patientName ?? "",
    patientPhone: initial ? formatPhone(initial.patientPhone) : prefill?.patientPhone ? formatPhone(prefill.patientPhone) : "",
    serviceId: initial?.service.id ?? prefill?.serviceId ?? "",
    doctorId: initial?.doctor.id ?? prefill?.doctorId ?? "",
    dateKey: initial?.dateKey ?? prefill?.dateKey ?? todayKey(),
    time: initial?.time ?? prefill?.time ?? "",
    comment: initial?.comment ?? prefill?.comment ?? "",
    adminNote: initial?.adminNote ?? "",
    ignoreSchedule: false,
    status: "CONFIRMED",
  }));
  const [slots, setSlots] = useState<string[] | null>(null);
  const [known, setKnown] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<AppointmentFormInput>) => setValues((v) => ({ ...v, ...patch }));

  const doctors = useMemo(
    () => catalog.doctors.filter((d) => (d.isActive && (!values.serviceId || d.serviceIds.includes(values.serviceId))) || d.id === values.doctorId),
    [catalog.doctors, values.serviceId, values.doctorId],
  );

  // Free times for the chosen doctor/service/day.
  useEffect(() => {
    if (!values.serviceId || !values.doctorId || !values.dateKey || values.ignoreSchedule) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- nothing to load
      setSlots(null);
      return;
    }
    const ctrl = new AbortController();
    setSlots(null);
    const qs = new URLSearchParams({ serviceId: values.serviceId, doctorId: values.doctorId, date: values.dateKey, ...(initial ? { exclude: initial.id } : {}) });
    fetch(`/api/admin/slots?${qs}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((d: { slots?: string[] }) => setSlots(d.slots ?? []))
      .catch(() => {});
    return () => ctrl.abort();
  }, [values.serviceId, values.doctorId, values.dateKey, values.ignoreSchedule, initial]);

  const lookupClient = async () => {
    if (initial) return;
    const found = await findClientByPhoneAction(values.patientPhone);
    setKnown(found ? found.name : null);
    if (found && !values.patientName.trim()) set({ patientName: found.name });
  };

  const submit = async () => {
    setError(null);
    setSaving(true);
    const action = onSubmit ?? createAppointmentAction;
    const res = await action(values);
    setSaving(false);
    if (res.ok) onDone(res.data);
    else setError(res.error);
  };

  const timeOptions = slots ?? [];
  const keepCurrent = initial && values.time && !timeOptions.includes(values.time) && !values.ignoreSchedule;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Telefon" hint={known ? `Mavjud mijoz: ${known}` : undefined}>
          {(id) => <PhoneInput id={id} value={values.patientPhone} onChange={(v) => set({ patientPhone: v })} onBlur={lookupClient} />}
        </Field>
        <Field label="Bemor ismi">
          {(id) => <Input id={id} value={values.patientName} onChange={(e) => set({ patientName: e.target.value })} placeholder="Ism va familiya" />}
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Xizmat">
          {(id) => (
            <Select id={id} value={values.serviceId} onChange={(e) => set({ serviceId: e.target.value, time: "" })}>
              <option value="">— Tanlang —</option>
              {catalog.services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} · {s.durationMin} daq{s.isActive ? "" : " (arxiv)"}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Shifokor">
          {(id) => (
            <Select id={id} value={values.doctorId} onChange={(e) => set({ doctorId: e.target.value, time: "" })}>
              <option value="">— Tanlang —</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                  {d.isActive ? "" : " (arxiv)"}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Sana">
          {(id) => <Input id={id} type="date" value={values.dateKey} onChange={(e) => set({ dateKey: e.target.value, time: "" })} />}
        </Field>
        {values.ignoreSchedule ? (
          <Field label="Vaqt (qoʻlda)">
            {(id) => <Input id={id} type="time" step={300} value={values.time} onChange={(e) => set({ time: e.target.value })} />}
          </Field>
        ) : (
          <div className="hidden sm:block" />
        )}
      </div>

      {!values.ignoreSchedule ? (
        <div>
          <p className="mb-2 text-sm font-medium text-ink-soft">Boʻsh vaqtlar</p>
          {!values.serviceId || !values.doctorId ? (
            <p className="rounded-xl bg-canvas px-3 py-3 text-sm text-muted">Avval xizmat va shifokorni tanlang</p>
          ) : slots === null ? (
            <div className="flex justify-center py-3 text-brand-500">
              <Spinner />
            </div>
          ) : timeOptions.length || keepCurrent ? (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {keepCurrent ? (
                <button type="button" className="h-9 rounded-lg border border-brand-500 bg-brand-50 text-sm font-semibold text-brand-600" title="Joriy vaqt">
                  {values.time}
                </button>
              ) : null}
              {timeOptions.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => set({ time: t })}
                  className={cn(
                    "h-9 rounded-lg border text-sm font-semibold transition-colors",
                    values.time === t ? "border-brand-500 bg-brand-500 text-white" : "border-line bg-white hover:border-brand-300",
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          ) : (
            <p className="rounded-xl bg-warning-50 px-3 py-3 text-sm text-warning-600">
              Bu kunda shifokorning boʻsh vaqti yoʻq yoki u ishlamaydi.
            </p>
          )}
        </div>
      ) : null}
      <Switch
        checked={Boolean(values.ignoreSchedule)}
        onChange={(v) => set({ ignoreSchedule: v })}
        label="Ish jadvalidan tashqari vaqt (faqat band vaqtlar tekshiriladi)"
      />

      {!initial ? (
        <Field label="Holat">
          {(id) => (
            <Select id={id} value={values.status} onChange={(e) => set({ status: e.target.value as AppointmentFormInput["status"] })}>
              {["CONFIRMED", "NEW"].map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </Select>
          )}
        </Field>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Mijoz izohi" optional="ixtiyoriy">
          {(id) => <Textarea id={id} rows={2} value={values.comment ?? ""} onChange={(e) => set({ comment: e.target.value })} />}
        </Field>
        <Field label="Admin izohi" optional="ichki">
          {(id) => <Textarea id={id} rows={2} value={values.adminNote ?? ""} onChange={(e) => set({ adminNote: e.target.value })} />}
        </Field>
      </div>

      {error ? <p className="rounded-xl bg-danger-50 px-3 py-2 text-sm text-danger-600">{error}</p> : null}
      <Button block size="lg" loading={saving} onClick={submit} disabled={!values.time}>
        {submitLabel}
      </Button>
    </div>
  );
}
