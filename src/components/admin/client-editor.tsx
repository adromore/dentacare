"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { updateClientAction } from "@/app/admin/actions/clients";
import { Button } from "@/components/ui/button";
import { Field, Input, PhoneInput, Textarea } from "@/components/ui/field";
import { Avatar } from "@/components/ui/misc";
import { useToast } from "@/components/ui/toast";
import { formatPhone } from "@/lib/phone";

export function ClientEditor({
  client,
}: {
  client: { id: string; name: string; phone: string; telegramUsername: string | null; telegramLinked: boolean; note: string | null; locale: string };
}) {
  const toast = useToast();
  const [values, setValues] = useState({ name: client.name, phone: formatPhone(client.phone), note: client.note ?? "" });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    const res = await updateClientAction(client.id, values);
    setSaving(false);
    toast(res.ok ? "Saqlandi" : res.error, res.ok ? "success" : "error");
  };

  return (
    <section className="card space-y-4 p-5">
      <div className="flex items-center gap-3">
        <Avatar name={client.name} className="size-14 rounded-full text-lg" />
        <div className="min-w-0">
          <p className="truncate font-semibold text-ink">{client.name}</p>
          <a href={`tel:${client.phone}`} className="text-sm text-brand-600">
            {formatPhone(client.phone)}
          </a>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 text-xs">
        {client.telegramUsername ? (
          <a href={`https://t.me/${client.telegramUsername}`} target="_blank" rel="noreferrer" className="rounded-full bg-brand-50 px-2.5 py-1 font-semibold text-brand-600">
            @{client.telegramUsername}
          </a>
        ) : null}
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold ${client.telegramLinked ? "bg-success-50 text-success-600" : "bg-slate-100 text-slate-500"}`}>
          <Send className="size-3" /> {client.telegramLinked ? "Telegram bogʻlangan" : "Telegram bogʻlanmagan"}
        </span>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-500 uppercase">{client.locale}</span>
      </div>
      <Field label="Ism">{(id) => <Input id={id} value={values.name} onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))} />}</Field>
      <Field label="Telefon">{(id) => <PhoneInput id={id} value={values.phone} onChange={(phone) => setValues((v) => ({ ...v, phone }))} />}</Field>
      <Field label="Izoh (ichki)">
        {(id) => <Textarea id={id} rows={3} value={values.note} onChange={(e) => setValues((v) => ({ ...v, note: e.target.value }))} placeholder="Allergiya, afzal koʻrgan vaqt…" />}
      </Field>
      <Button block loading={saving} onClick={save}>
        Saqlash
      </Button>
    </section>
  );
}
