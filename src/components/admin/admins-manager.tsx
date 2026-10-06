"use client";

import { useState } from "react";
import { Mail, Send, Trash2, UserPlus } from "lucide-react";
import { addTelegramAdminAction, removeAdminAction, unlinkAdminTelegramByIdAction } from "@/app/admin/actions/admins";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Avatar, EmptyState } from "@/components/ui/misc";
import { useToast } from "@/components/ui/toast";

export type AdminRow = {
  id: string;
  name: string;
  email: string | null;
  telegramId: string | null;
  username: string | null;
  isMe: boolean;
};

export type TelegramCandidate = { id: string; name: string | null; username: string | null; lastSeenAt: string };

function ago(iso: string) {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (min < 1) return "hozirgina";
  if (min < 60) return `${min} daqiqa oldin`;
  const h = Math.round(min / 60);
  return h < 24 ? `${h} soat oldin` : `${Math.round(h / 24)} kun oldin`;
}

export function AdminsManager({
  admins,
  candidates,
  botUsername,
}: {
  admins: AdminRow[];
  candidates: TelegramCandidate[];
  botUsername: string;
}) {
  const toast = useToast();
  const [form, setForm] = useState({ telegramId: "", name: "" });
  const [busy, setBusy] = useState<string | null>(null);

  const add = async (telegramId: string, name: string) => {
    setBusy(`add:${telegramId}`);
    const res = await addTelegramAdminAction({ telegramId, name });
    setBusy(null);
    if (res.ok) {
      toast("Admin qoʻshildi — botda unga xabar yuborildi");
      setForm({ telegramId: "", name: "" });
    } else toast(res.error, "error");
  };

  const remove = async (a: AdminRow) => {
    const what = a.email ? `${a.name} — Telegram orqali kirishni oʻchirasizmi? (email bilan kirishi qoladi)` : `${a.name} adminlikdan oʻchirilsinmi?`;
    if (!window.confirm(what)) return;
    setBusy(`rm:${a.id}`);
    const res = a.email ? await unlinkAdminTelegramByIdAction(a.id) : await removeAdminAction(a.id);
    setBusy(null);
    toast(res.ok ? "Oʻchirildi" : res.error, res.ok ? "success" : "error");
  };

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        <section className="card divide-y divide-line">
          {admins.map((a) => (
            <div key={a.id} className="flex items-center gap-3 px-4 py-3.5">
              <Avatar name={a.name} className="size-11 rounded-full text-sm" />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                  {a.name}
                  {a.isMe ? <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-600">Siz</span> : null}
                </p>
                <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted">
                  {a.telegramId ? (
                    <span className="inline-flex items-center gap-1">
                      <Send className="size-3 text-brand-500" /> ID {a.telegramId}
                      {a.username ? ` · @${a.username}` : ""}
                    </span>
                  ) : (
                    <span className="text-warning-600">Telegram ulanmagan</span>
                  )}
                  {a.email ? (
                    <span className="inline-flex items-center gap-1">
                      <Mail className="size-3" /> {a.email}
                    </span>
                  ) : null}
                </div>
              </div>
              {!a.isMe && (a.telegramId || !a.email) ? (
                <Button variant="ghost" size="icon" loading={busy === `rm:${a.id}`} onClick={() => remove(a)} aria-label="Oʻchirish" title="Oʻchirish">
                  <Trash2 className="text-danger-600" />
                </Button>
              ) : null}
            </div>
          ))}
        </section>

        <section className="card p-5">
          <h2 className="font-semibold text-ink">Botga yaqinda yozganlar</h2>
          <p className="text-xs text-muted">Yangi xodim botga /start yoki /id yozsin — u shu yerda paydo boʻladi</p>
          {candidates.length ? (
            <ul className="mt-3 divide-y divide-line">
              {candidates.map((c) => (
                <li key={c.id} className="flex items-center gap-3 py-2.5">
                  <Avatar name={c.name ?? c.username ?? "?"} className="size-9 rounded-full text-xs" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">
                      {c.name ?? "—"} {c.username ? <span className="font-normal text-muted">@{c.username}</span> : null}
                    </p>
                    <p className="text-xs text-muted">
                      ID {c.id} · {ago(c.lastSeenAt)}
                    </p>
                  </div>
                  <Button size="sm" variant="secondary" loading={busy === `add:${c.id}`} onClick={() => add(c.id, c.name ?? "")}>
                    <UserPlus /> Admin qilish
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Hozircha hech kim yozmagan" text={botUsername ? `@${botUsername} ga /start yuboring` : undefined} className="py-6" />
          )}
        </section>
      </div>

      <section className="card space-y-4 p-5 lg:sticky lg:top-6">
        <h2 className="flex items-center gap-2 font-semibold text-ink">
          <UserPlus className="size-4 text-brand-500" /> Admin qoʻshish
        </h2>
        <p className="text-sm text-ink-soft">
          Admin botda <b>🛠 Admin panel</b> tugmasi orqali panelni parolsiz ochadi — kirish faqat Telegram ID boʻyicha tekshiriladi.
        </p>
        <Field label="Telegram ID" hint="Odam botga /id yozsa, bot uning ID raqamini koʻrsatadi">
          {(id) => (
            <Input
              id={id}
              inputMode="numeric"
              placeholder="123456789"
              value={form.telegramId}
              onChange={(e) => setForm((f) => ({ ...f, telegramId: e.target.value.replace(/\D/g, "") }))}
            />
          )}
        </Field>
        <Field label="Ism" optional="ixtiyoriy">
          {(id) => <Input id={id} placeholder="Masalan: Dilnoza (registratura)" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />}
        </Field>
        <Button block loading={busy === `add:${form.telegramId}`} disabled={form.telegramId.length < 5} onClick={() => add(form.telegramId, form.name)}>
          <UserPlus /> Qoʻshish
        </Button>
      </section>
    </div>
  );
}
