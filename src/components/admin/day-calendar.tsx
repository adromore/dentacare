"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { AdminAppointment, AdminCatalog } from "@/server/admin-queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Avatar } from "@/components/ui/misc";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import { addDays, hhmmToMinutes, minutesToHHMM, todayKey } from "@/lib/time";
import { cn } from "@/lib/utils";
import { AppointmentForm, type AppointmentPrefill } from "./appointment-form";
import { AppointmentSheet } from "./appointment-sheet";
import { useFilterParams, FilterSelect } from "./filters";
import { STATUS_LABELS, WEEKDAYS } from "./labels";

export type CalendarDoctor = {
  id: string;
  name: string;
  photoUrl: string | null;
  work: { start: number; end: number; breakStart: number | null; breakEnd: number | null } | null;
  offReason: string | null;
};

const HOUR_PX = 80;
const BLOCK: Record<string, string> = {
  NEW: "border-warning-600 bg-warning-50 text-ink",
  CONFIRMED: "border-brand-500 bg-brand-50 text-ink",
  COMPLETED: "border-success-600 bg-success-50 text-ink",
  NO_SHOW: "border-slate-400 bg-slate-100 text-slate-500",
};
const DOT: Record<string, string> = {
  NEW: "bg-warning-600",
  CONFIRMED: "bg-brand-500",
  COMPLETED: "bg-success-600",
  NO_SHOW: "bg-slate-400",
};

export function DayCalendar({
  dateKey,
  doctors,
  appointments,
  catalog,
  allDoctors,
  doctorFilter,
}: {
  dateKey: string;
  doctors: CalendarDoctor[];
  appointments: AdminAppointment[];
  catalog: AdminCatalog;
  allDoctors: { id: string; name: string }[];
  doctorFilter: string;
}) {
  const { set } = useFilterParams();
  const toast = useToast();
  const [selected, setSelected] = useState<AdminAppointment | null>(null);
  const [creating, setCreating] = useState<AppointmentPrefill | null>(null);

  const minutes = [
    9 * 60,
    18 * 60,
    ...doctors.flatMap((d) => (d.work ? [d.work.start, d.work.end] : [])),
    ...appointments.flatMap((a) => [hhmmToMinutes(a.time), hhmmToMinutes(a.endTime)]),
  ];
  const from = Math.floor(Math.min(...minutes) / 60) * 60;
  const to = Math.ceil(Math.max(...minutes) / 60) * 60;
  const hours = Array.from({ length: (to - from) / 60 }, (_, i) => from + i * 60);
  const px = (m: number) => ((m - from) / 60) * HOUR_PX;
  const weekday = new Date(`${dateKey}T00:00:00Z`).getUTCDay();
  const dayLabel = `${WEEKDAYS[weekday === 0 ? 6 : weekday - 1]}`;

  const byDoctor = (id: string) => appointments.filter((a) => a.doctor.id === id);

  return (
    <>
      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button variant="outline" size="icon" onClick={() => set({ date: addDays(dateKey, -1) })} aria-label="Oldingi kun">
          <ChevronLeft />
        </Button>
        <Input type="date" value={dateKey} onChange={(e) => e.target.value && set({ date: e.target.value })} className="h-10 w-auto" />
        <Button variant="outline" size="icon" onClick={() => set({ date: addDays(dateKey, 1) })} aria-label="Keyingi kun">
          <ChevronRight />
        </Button>
        <Button variant={dateKey === todayKey() ? "secondary" : "outline"} size="sm" className="h-10" onClick={() => set({ date: null })}>
          Bugun
        </Button>
        <span className="px-1 font-semibold text-ink">{dayLabel}</span>
        <div className="ml-auto">
          <FilterSelect name="doctor" value={doctorFilter} options={[{ value: "", label: "Barcha shifokorlar" }, ...allDoctors.map((d) => ({ value: d.id, label: d.name }))]} />
        </div>
      </div>

      {/* Phones: simple list "09:00 — Ali Karimov — Tish tozalash" */}
      <div className="space-y-3 md:hidden">
        {doctors.map((d) => (
          <div key={d.id} className="card p-4">
            <div className="mb-2 flex items-center gap-2">
              <Avatar src={d.photoUrl} name={d.name} className="size-8 rounded-lg text-xs" />
              <p className="font-semibold text-ink">{d.name}</p>
              <span className="ml-auto text-xs text-muted">
                {d.work ? `${minutesToHHMM(d.work.start)}–${minutesToHHMM(d.work.end)}` : d.offReason ?? "Ishlamaydi"}
              </span>
            </div>
            {byDoctor(d.id).length ? (
              <ul className="divide-y divide-line">
                {byDoctor(d.id).map((a) => (
                  <li key={a.id}>
                    <button onClick={() => setSelected(a)} className="flex w-full items-center gap-2 py-2 text-left text-sm">
                      <span className={cn("size-2 shrink-0 rounded-full", DOT[a.status])} />
                      <span className="font-semibold text-ink">{a.time}</span>
                      <span className="text-muted">—</span>
                      <span className="truncate text-ink">{a.patientName}</span>
                      <span className="text-muted">—</span>
                      <span className="truncate text-muted">{a.service.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-2 text-sm text-muted">Qabullar yoʻq</p>
            )}
          </div>
        ))}
      </div>

      {/* Larger screens: time grid, one column per doctor */}
      <div className="card hidden overflow-x-auto md:block">
        <div className="min-w-fit" style={{ display: "grid", gridTemplateColumns: `56px repeat(${doctors.length}, minmax(180px, 1fr))` }}>
          <div className="sticky left-0 z-10 border-b border-line bg-white" />
          {doctors.map((d) => (
            <div key={d.id} className="flex items-center gap-2 border-b border-l border-line px-3 py-3">
              <Avatar src={d.photoUrl} name={d.name} className="size-8 rounded-lg text-xs" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{d.name.replace(/^Dr\.\s*/, "")}</p>
                <p className="text-xs text-muted">
                  {d.work ? `${minutesToHHMM(d.work.start)}–${minutesToHHMM(d.work.end)}` : d.offReason ?? "Ishlamaydi"}
                </p>
              </div>
            </div>
          ))}

          <div className="sticky left-0 z-10 bg-white" style={{ height: hours.length * HOUR_PX }}>
            {hours.map((h) => (
              <span key={h} className="absolute right-2 -translate-y-1/2 text-[11px] text-muted" style={{ top: px(h) || 8 }}>
                {minutesToHHMM(h)}
              </span>
            ))}
          </div>
          {doctors.map((d) => (
            <div
              key={d.id}
              className="relative cursor-copy border-l border-line"
              style={{ height: hours.length * HOUR_PX }}
              onClick={(e) => {
                if (!d.work) return;
                const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
                const m = from + Math.floor(((y / HOUR_PX) * 60) / 30) * 30;
                setCreating({ doctorId: d.id, dateKey, time: minutesToHHMM(m) });
              }}
              title="Boʻsh joyni bosib yangi qabul qoʻshing"
            >
              {/* hour lines */}
              {hours.map((h) => (
                <div key={h} className="absolute inset-x-0 border-t border-line/70" style={{ top: px(h) }} />
              ))}
              {/* non-working time */}
              {d.work ? (
                <>
                  <div className="absolute inset-x-0 top-0 bg-slate-100/70" style={{ height: px(d.work.start) }} />
                  <div className="absolute inset-x-0 bottom-0 bg-slate-100/70" style={{ top: px(d.work.end) }} />
                  {d.work.breakStart != null && d.work.breakEnd != null ? (
                    <div
                      className="absolute inset-x-0 flex items-center justify-center bg-[repeating-linear-gradient(135deg,#eef2f8_0_6px,#f8fafd_6px_12px)] text-[11px] text-muted"
                      style={{ top: px(d.work.breakStart), height: px(d.work.breakEnd) - px(d.work.breakStart) }}
                    >
                      Tanaffus
                    </div>
                  ) : null}
                </>
              ) : (
                <div className="absolute inset-0 flex items-start justify-center bg-slate-100/70 pt-6 text-xs text-muted">{d.offReason ?? "Ishlamaydi"}</div>
              )}
              {/* appointments */}
              {byDoctor(d.id).map((a) => {
                const start = hhmmToMinutes(a.time);
                const end = hhmmToMinutes(a.endTime);
                return (
                  <button
                    key={a.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelected(a);
                    }}
                    className={cn("absolute inset-x-1.5 overflow-hidden rounded-lg border-l-4 px-2 py-1 text-left text-xs shadow-sm transition hover:shadow-md", BLOCK[a.status])}
                    style={{ top: px(start) + 1, height: Math.max(22, px(end) - px(start) - 2) }}
                    title={`${a.time}–${a.endTime} · ${a.patientName} · ${a.service.name} · ${STATUS_LABELS[a.status]}`}
                  >
                    <p className="truncate font-semibold">
                      {a.time} {a.patientName}
                    </p>
                    <p className="truncate opacity-75">{a.service.name}</p>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted">
        {Object.keys(DOT).map((s) => (
          <span key={s} className="flex items-center gap-1.5">
            <span className={cn("size-2.5 rounded-full", DOT[s])} /> {STATUS_LABELS[s]}
          </span>
        ))}
      </div>

      <AppointmentSheet appointment={selected} catalog={catalog} onClose={() => setSelected(null)} onChanged={setSelected} />
      <Sheet open={Boolean(creating)} onClose={() => setCreating(null)} title="Yangi qabul" size="lg">
        {creating ? (
          <AppointmentForm
            catalog={catalog}
            prefill={creating}
            submitLabel="Qabulni yaratish"
            onDone={() => {
              toast("Qabul yaratildi");
              setCreating(null);
            }}
          />
        ) : null}
      </Sheet>
    </>
  );
}
