"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarOff, Plus, Trash2 } from "lucide-react";
import { addTimeOffAction, removeTimeOffAction, saveDoctorAction, type DoctorInput } from "@/app/admin/actions/doctors";
import { Button } from "@/components/ui/button";
import { Field, Input, Switch } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { ImageField } from "./image-field";
import { LocalizedField } from "./localized-field";
import { WEEKDAYS, shortDate } from "./labels";

export type TimeOffRow = { id: string; startDate: string; endDate: string; reason: string | null };

export function DoctorForm({
  id,
  initial,
  services,
  timeOff,
}: {
  id: string | null;
  initial: DoctorInput;
  services: { id: string; name: string; isActive: boolean }[];
  timeOff: TimeOffRow[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [v, setV] = useState<DoctorInput>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<DoctorInput>) => setV((x) => ({ ...x, ...patch }));
  const setDay = (i: number, patch: Partial<DoctorInput["schedule"][number]>) =>
    set({ schedule: v.schedule.map((d, j) => (j === i ? { ...d, ...patch } : d)) });

  const save = async () => {
    setSaving(true);
    setError(null);
    const res = await saveDoctorAction(id, v);
    setSaving(false);
    if (!res.ok) return setError(res.error);
    toast("Saqlandi");
    if (!id) router.replace(`/admin/doctors/${res.data.id}`);
  };

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        <section className="card space-y-4 p-5">
          <h2 className="font-semibold text-ink">Asosiy maʼlumotlar</h2>
          <ImageField value={v.photoUrl} onChange={(photoUrl) => set({ photoUrl })} folder="doctors" round />
          <Field label="Ism familiya">{(fid) => <Input id={fid} value={v.name} onChange={(e) => set({ name: e.target.value })} placeholder="Dr. Ism Familiya" />}</Field>
          <LocalizedField label="Mutaxassislik" value={v.specialty} onChange={(specialty) => set({ specialty })} />
          <div className="grid grid-cols-3 gap-3">
            <Field label="Tajriba (yil)">
              {(fid) => <Input id={fid} type="number" min={0} value={v.experienceYears} onChange={(e) => set({ experienceYears: Number(e.target.value) })} />}
            </Field>
            <Field label="Reyting">
              {(fid) => <Input id={fid} type="number" step={0.1} min={0} max={5} value={v.rating} onChange={(e) => set({ rating: Number(e.target.value) })} />}
            </Field>
            <Field label="Sharhlar">
              {(fid) => <Input id={fid} type="number" min={0} value={v.reviewsCount} onChange={(e) => set({ reviewsCount: Number(e.target.value) })} />}
            </Field>
          </div>
          <LocalizedField label="Qisqa bio" value={v.bio} onChange={(bio) => set({ bio })} multiline />
        </section>

        <section className="card p-5">
          <h2 className="font-semibold text-ink">Ish jadvali</h2>
          <p className="mb-4 text-xs text-muted">Mijozlarga faqat shu vaqtlardagi boʻsh slotlar koʻrsatiladi</p>
          <div className="space-y-2">
            {v.schedule.map((d, i) => (
              <div key={d.weekday} className={cn("rounded-2xl border p-3", d.working ? "border-brand-100 bg-brand-50/40" : "border-line bg-canvas")}>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="w-36">
                    <Switch checked={d.working} onChange={(working) => setDay(i, { working })} label={WEEKDAYS[i]} />
                  </div>
                  {d.working ? (
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <Input type="time" value={d.start} onChange={(e) => setDay(i, { start: e.target.value })} className="h-9 w-28" aria-label="Boshlanish" />
                      <span className="text-muted">–</span>
                      <Input type="time" value={d.end} onChange={(e) => setDay(i, { end: e.target.value })} className="h-9 w-28" aria-label="Tugash" />
                      <span className="ml-2 text-xs text-muted">Tanaffus</span>
                      <Input type="time" value={d.breakStart} onChange={(e) => setDay(i, { breakStart: e.target.value })} className="h-9 w-28" aria-label="Tanaffus boshlanishi" />
                      <span className="text-muted">–</span>
                      <Input type="time" value={d.breakEnd} onChange={(e) => setDay(i, { breakEnd: e.target.value })} className="h-9 w-28" aria-label="Tanaffus tugashi" />
                    </div>
                  ) : (
                    <span className="text-sm text-muted">Dam olish kuni</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="space-y-4 lg:sticky lg:top-6">
        <section className="card space-y-4 p-5">
          <h2 className="font-semibold text-ink">Xizmatlari</h2>
          <div className="space-y-2">
            {services.map((s) => (
              <label key={s.id} className="flex cursor-pointer items-center gap-3 text-sm text-ink">
                <input
                  type="checkbox"
                  className="size-4.5 accent-brand-500"
                  checked={v.serviceIds.includes(s.id)}
                  onChange={(e) =>
                    set({ serviceIds: e.target.checked ? [...v.serviceIds, s.id] : v.serviceIds.filter((x) => x !== s.id) })
                  }
                />
                {s.name}
                {s.isActive ? null : <span className="text-xs text-muted">(arxiv)</span>}
              </label>
            ))}
          </div>
        </section>
        <section className="card space-y-4 p-5">
          <Switch checked={v.isActive} onChange={(isActive) => set({ isActive })} label={v.isActive ? "Faol — mijozlarga koʻrinadi" : "Arxivda — yashirin"} />
          <Field label="Tartib raqami" hint="Kichik raqam roʻyxatda yuqorida">
            {(fid) => <Input id={fid} type="number" value={v.sortOrder} onChange={(e) => set({ sortOrder: Number(e.target.value) })} />}
          </Field>
          {error ? <p className="rounded-xl bg-danger-50 px-3 py-2 text-sm text-danger-600">{error}</p> : null}
          <Button block size="lg" loading={saving} onClick={save}>
            Saqlash
          </Button>
        </section>
        {id ? <TimeOffEditor doctorId={id} rows={timeOff} /> : null}
      </div>
    </div>
  );
}

function TimeOffEditor({ doctorId, rows }: { doctorId: string; rows: TimeOffRow[] }) {
  const toast = useToast();
  const [form, setForm] = useState({ startDate: "", endDate: "", reason: "" });
  const [busy, setBusy] = useState(false);

  const add = async () => {
    setBusy(true);
    const res = await addTimeOffAction(doctorId, { ...form, endDate: form.endDate || form.startDate });
    setBusy(false);
    if (res.ok) {
      setForm({ startDate: "", endDate: "", reason: "" });
      toast("Qoʻshildi");
    } else toast(res.error, "error");
  };

  return (
    <section className="card space-y-3 p-5">
      <h2 className="flex items-center gap-2 font-semibold text-ink">
        <CalendarOff className="size-4 text-brand-500" /> Dam olish / taʼtil kunlari
      </h2>
      {rows.length ? (
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-2 rounded-xl bg-canvas px-3 py-2 text-sm">
              <span>
                {shortDate(r.startDate)}
                {r.endDate !== r.startDate ? ` – ${shortDate(r.endDate)}` : ""}
                {r.reason ? <span className="text-muted"> · {r.reason}</span> : null}
              </span>
              <button
                onClick={async () => {
                  const res = await removeTimeOffAction(r.id);
                  if (!res.ok) toast(res.error, "error");
                }}
                className="rounded-lg p-1.5 text-muted hover:bg-white hover:text-danger-600"
                aria-label="Oʻchirish"
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">Rejalashtirilgan dam olish kunlari yoʻq</p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Input type="date" value={form.startDate} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))} className="h-10" aria-label="Boshlanish" />
        <Input type="date" value={form.endDate} onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))} className="h-10" aria-label="Tugash" />
      </div>
      <Input value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} placeholder="Sabab (masalan: taʼtil)" className="h-10" />
      <Button variant="secondary" block loading={busy} disabled={!form.startDate} onClick={add}>
        <Plus /> Qoʻshish
      </Button>
    </section>
  );
}
