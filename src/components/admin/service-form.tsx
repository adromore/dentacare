"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveServiceAction, type ServiceInput } from "@/app/admin/actions/services";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Switch, Textarea } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { formatNumber } from "@/lib/utils";
import { LOCALES } from "@/i18n/dictionaries";
import { CATEGORY_LABELS } from "./labels";
import { ImageField } from "./image-field";
import { LocalizedField } from "./localized-field";

export function ServiceForm({ id, initial }: { id: string | null; initial: ServiceInput }) {
  const router = useRouter();
  const toast = useToast();
  const [v, setV] = useState<ServiceInput>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<ServiceInput>) => setV((x) => ({ ...x, ...patch }));

  const save = async () => {
    setSaving(true);
    setError(null);
    const res = await saveServiceAction(id, v);
    setSaving(false);
    if (!res.ok) return setError(res.error);
    toast("Saqlandi");
    if (!id) router.replace(`/admin/services/${res.data.id}`);
  };

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_360px]">
      <div className="space-y-4">
        <section className="card space-y-4 p-5">
          <h2 className="font-semibold text-ink">Tavsif</h2>
          <LocalizedField label="Nomi" value={v.name} onChange={(name) => set({ name })} />
          <LocalizedField label="Qisqa izoh" value={v.shortDescription} onChange={(shortDescription) => set({ shortDescription })} />
          <LocalizedField label="Toʻliq tavsif" value={v.description} onChange={(description) => set({ description })} multiline rows={4} />
          <div className="grid gap-3 lg:grid-cols-3">
            {LOCALES.map((lang) => (
              <Field key={lang} label={`Afzalliklar · ${lang.toUpperCase()}`} hint="Har bir qatorda bittadan">
                {(fid) => (
                  <Textarea
                    id={fid}
                    rows={4}
                    value={v.benefits[lang].join("\n")}
                    onChange={(e) => set({ benefits: { ...v.benefits, [lang]: e.target.value.split("\n") } })}
                  />
                )}
              </Field>
            ))}
          </div>
        </section>
        <section className="card space-y-4 p-5">
          <h2 className="font-semibold text-ink">Rasm</h2>
          <ImageField value={v.imageUrl} onChange={(imageUrl) => set({ imageUrl })} folder="services" illustrations />
        </section>
      </div>

      <section className="card space-y-4 p-5 lg:sticky lg:top-6">
        <Field label="Kategoriya">
          {(fid) => (
            <Select id={fid} value={v.category} onChange={(e) => set({ category: e.target.value })}>
              {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Narx turi">
            {(fid) => (
              <Select id={fid} value={v.priceType} onChange={(e) => set({ priceType: e.target.value as ServiceInput["priceType"] })}>
                <option value="FIXED">Aniq narx</option>
                <option value="FROM">…dan boshlab</option>
                <option value="FREE">Bepul</option>
              </Select>
            )}
          </Field>
          <Field label="Narx (UZS)" hint={v.priceType !== "FREE" && v.price ? formatNumber(v.price) : undefined}>
            {(fid) => (
              <Input id={fid} type="number" min={0} step={10000} disabled={v.priceType === "FREE"} value={v.price} onChange={(e) => set({ price: Number(e.target.value) })} />
            )}
          </Field>
        </div>
        <Field label="Davomiyligi (daqiqa)" hint="Shuncha vaqt shifokor jadvalida band boʻladi">
          {(fid) => <Input id={fid} type="number" min={10} step={5} value={v.durationMin} onChange={(e) => set({ durationMin: Number(e.target.value) })} />}
        </Field>
        <Field label="Slug (URL)" hint="Boʻsh qoldirilsa nomdan yaratiladi">
          {(fid) => <Input id={fid} value={v.slug} onChange={(e) => set({ slug: e.target.value })} placeholder="tish-tozalash" />}
        </Field>
        <Field label="Tartib raqami">{(fid) => <Input id={fid} type="number" value={v.sortOrder} onChange={(e) => set({ sortOrder: Number(e.target.value) })} />}</Field>
        <Switch checked={v.isActive} onChange={(isActive) => set({ isActive })} label={v.isActive ? "Faol — saytda koʻrinadi" : "Arxivda — yashirin"} />
        {error ? <p className="rounded-xl bg-danger-50 px-3 py-2 text-sm text-danger-600">{error}</p> : null}
        <Button block size="lg" loading={saving} onClick={save}>
          Saqlash
        </Button>
      </section>
    </div>
  );
}
