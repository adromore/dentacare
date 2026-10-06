"use client";

import { useState, type ReactNode } from "react";
import { Bot, KeyRound, Send, ShieldCheck } from "lucide-react";
import {
  createAdminTelegramLinkAction,
  saveSettingsAction,
  setupBotAction,
  testAdminMessageAction,
  unlinkAdminTelegramAction,
  type SettingsInput,
} from "@/app/admin/actions/settings";
import { changePasswordAction } from "@/app/admin/actions/auth";
import { Button } from "@/components/ui/button";
import { Field, Input, PhoneInput, Select, Switch } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { LocalizedField } from "./localized-field";

type BotStatus =
  | { configured: false }
  | { configured: true; username?: string; webhookUrl?: string; pending?: number; lastError?: string | null; error?: string };

export function SettingsForm({
  initial,
  bot,
  appUrl,
  adminTelegramLinked,
}: {
  initial: SettingsInput;
  bot: BotStatus;
  appUrl: string;
  adminTelegramLinked: boolean;
}) {
  const toast = useToast();
  const [v, setV] = useState<SettingsInput>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<SettingsInput>) => setV((x) => ({ ...x, ...patch }));
  const setStat = (i: number, patch: Partial<SettingsInput["stats"][number]>) =>
    set({ stats: v.stats.map((s, j) => (j === i ? { ...s, ...patch } : s)) });

  const save = async () => {
    setSaving(true);
    setError(null);
    const res = await saveSettingsAction(v);
    setSaving(false);
    if (res.ok) toast("Sozlamalar saqlandi");
    else setError(res.error);
  };

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        <Section title="Klinika maʼlumotlari">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Klinika nomi">{(id) => <Input id={id} value={v.clinicName} onChange={(e) => set({ clinicName: e.target.value })} />}</Field>
            <Field label="Telefon">{(id) => <PhoneInput id={id} value={v.phone} onChange={(phone) => set({ phone })} />}</Field>
            <Field label="Telegram (kanal yoki admin)" hint="@ belgisisiz">
              {(id) => <Input id={id} value={v.telegramUsername} onChange={(e) => set({ telegramUsername: e.target.value })} placeholder="dentacare_uz" />}
            </Field>
            <Field label="Instagram">{(id) => <Input id={id} value={v.instagram} onChange={(e) => set({ instagram: e.target.value })} placeholder="dentacare.uz" />}</Field>
          </div>
          <LocalizedField label="Manzil" value={v.address} onChange={(address) => set({ address })} />
          <LocalizedField label="Ish vaqti" value={v.workingHours} onChange={(workingHours) => set({ workingHours })} hint="Masalan: Du–Sha: 09:00–18:00" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Xarita havolasi" hint="Yandex yoki Google Maps">
              {(id) => <Input id={id} value={v.mapUrl} onChange={(e) => set({ mapUrl: e.target.value })} />}
            </Field>
            <Field label="Xarita (embed) havolasi" hint="Saytdagi xarita uchun iframe URL">
              {(id) => <Input id={id} value={v.mapEmbedUrl} onChange={(e) => set({ mapEmbedUrl: e.target.value })} />}
            </Field>
          </div>
        </Section>

        <Section title="Ishonch koʻrsatkichlari" subtitle="Bosh sahifadagi raqamlar (tajriba, mijozlar soni…)">
          <div className="space-y-3">
            {v.stats.map((s, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[100px_1fr_1fr_1fr]">
                <Input value={s.value} onChange={(e) => setStat(i, { value: e.target.value })} placeholder="8+" aria-label="Qiymat" className="h-10" />
                <Input value={s.label.uz} onChange={(e) => setStat(i, { label: { ...s.label, uz: e.target.value } })} placeholder="Yillik tajriba (UZ)" className="h-10" />
                <Input value={s.label.ru} onChange={(e) => setStat(i, { label: { ...s.label, ru: e.target.value } })} placeholder="Лет опыта (RU)" className="h-10" />
                <Input value={s.label.en} onChange={(e) => setStat(i, { label: { ...s.label, en: e.target.value } })} placeholder="Years of experience (EN)" className="h-10" />
              </div>
            ))}
          </div>
        </Section>

        <Section title="Qabul qoidalari">
          <Switch
            checked={v.autoConfirm}
            onChange={(autoConfirm) => set({ autoConfirm })}
            label="Avtomatik tasdiqlash — onlayn qabullar darhol “Tasdiqlangan” boʻladi"
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Slot qadami">
              {(id) => (
                <Select id={id} value={v.slotStepMin} onChange={(e) => set({ slotStepMin: Number(e.target.value) })}>
                  {[15, 20, 30, 45, 60].map((m) => (
                    <option key={m} value={m}>
                      {m} daqiqa
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Necha kun oldinga" hint="Mijoz shuncha kun oldin yozila oladi">
              {(id) => <Input id={id} type="number" min={1} max={180} value={v.bookingHorizonDays} onChange={(e) => set({ bookingHorizonDays: Number(e.target.value) })} />}
            </Field>
            <Field label="Eng kamida (daqiqa)" hint="Qabulgacha minimal vaqt">
              {(id) => <Input id={id} type="number" min={0} step={15} value={v.minLeadMinutes} onChange={(e) => set({ minLeadMinutes: Number(e.target.value) })} />}
            </Field>
            <Field label="Oʻzgartirish chegarasi (soat)" hint="Mijoz shundan keyin bekor qila olmaydi">
              {(id) => <Input id={id} type="number" min={0} max={72} value={v.cancelCutoffHours} onChange={(e) => set({ cancelCutoffHours: Number(e.target.value) })} />}
            </Field>
          </div>
          <Field label="Eslatmalar (qabuldan necha soat oldin)" hint="Vergul bilan: 24, 2">
            {(id) => <Input id={id} value={v.reminderHours} onChange={(e) => set({ reminderHours: e.target.value })} className="max-w-xs" />}
          </Field>
        </Section>
      </div>

      <div className="space-y-4 xl:sticky xl:top-6">
        <Section title="Telegram">
          <BotPanel bot={bot} appUrl={appUrl} />
          <Field label="Admin chat ID" hint="Botni admin guruhiga qoʻshing va guruhda /chatid yozing">
            {(id) => <Input id={id} value={v.adminChatId} onChange={(e) => set({ adminChatId: e.target.value })} placeholder="-1001234567890" />}
          </Field>
          <TestMessageButton disabled={!v.adminChatId} />
        </Section>
        {bot.configured ? <AdminTelegramSection linked={adminTelegramLinked} /> : null}
        <section className="card space-y-3 p-5">
          {error ? <p className="rounded-xl bg-danger-50 px-3 py-2 text-sm text-danger-600">{error}</p> : null}
          <Button block size="lg" loading={saving} onClick={save}>
            Sozlamalarni saqlash
          </Button>
        </section>
        <PasswordSection />
      </div>
    </div>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section className="card space-y-4 p-5">
      <div>
        <h2 className="font-semibold text-ink">{title}</h2>
        {subtitle ? <p className="text-xs text-muted">{subtitle}</p> : null}
      </div>
      {children}
    </section>
  );
}

function BotPanel({ bot, appUrl }: { bot: BotStatus; appUrl: string }) {
  const toast = useToast();
  const [log, setLog] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  if (!bot.configured) {
    return (
      <p className="rounded-xl bg-warning-50 px-3 py-2.5 text-sm text-warning-600">
        Bot ulanmagan. <code>.env</code> ga <b>TELEGRAM_BOT_TOKEN</b> va <b>TELEGRAM_BOT_USERNAME</b> kiriting (BotFather’dan).
      </p>
    );
  }
  const expected = `${appUrl}/api/telegram/webhook`;
  return (
    <div className="space-y-3 text-sm">
      <div className="rounded-xl bg-canvas p-3">
        <p className="flex items-center gap-2 font-semibold text-ink">
          <Bot className="size-4 text-brand-500" /> {bot.username ? `@${bot.username}` : "Bot"}
        </p>
        {"error" in bot && bot.error ? <p className="mt-1 text-danger-600">{bot.error}</p> : null}
        <p className="mt-1 text-xs break-all text-muted">Webhook: {bot.webhookUrl || "oʻrnatilmagan"}</p>
        {bot.webhookUrl && bot.webhookUrl !== expected ? <p className="text-xs text-warning-600">Kutilgan: {expected}</p> : null}
        {bot.lastError ? <p className="text-xs text-danger-600">Oxirgi xato: {bot.lastError}</p> : null}
      </div>
      <Button
        variant="secondary"
        block
        loading={busy}
        onClick={async () => {
          setBusy(true);
          const res = await setupBotAction();
          setBusy(false);
          if (res.ok) setLog(res.data);
          else toast(res.error, "error");
        }}
      >
        Webhook va menyuni sozlash
      </Button>
      {log ? (
        <ul className="space-y-1 rounded-xl bg-canvas p-3 text-xs text-ink-soft">
          {log.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function TestMessageButton({ disabled }: { disabled: boolean }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="outline"
      block
      disabled={disabled}
      loading={busy}
      onClick={async () => {
        setBusy(true);
        const res = await testAdminMessageAction();
        setBusy(false);
        toast(res.ok ? "Test xabar yuborildi" : res.error, res.ok ? "success" : "error");
      }}
    >
      <Send /> Test xabar yuborish
    </Button>
  );
}

function PasswordSection() {
  const toast = useToast();
  const [form, setForm] = useState({ current: "", next: "" });
  const [busy, setBusy] = useState(false);
  return (
    <section className="card space-y-3 p-5">
      <h2 className="flex items-center gap-2 font-semibold text-ink">
        <KeyRound className="size-4 text-brand-500" /> Parolni oʻzgartirish
      </h2>
      <Input type="password" autoComplete="current-password" placeholder="Joriy parol" value={form.current} onChange={(e) => setForm((f) => ({ ...f, current: e.target.value }))} className="h-10" />
      <Input type="password" autoComplete="new-password" placeholder="Yangi parol (8+ belgi)" value={form.next} onChange={(e) => setForm((f) => ({ ...f, next: e.target.value }))} className="h-10" />
      <Button
        variant="outline"
        block
        loading={busy}
        disabled={!form.current || !form.next}
        onClick={async () => {
          setBusy(true);
          const res = await changePasswordAction(form.current, form.next);
          setBusy(false);
          if (res.ok) setForm({ current: "", next: "" });
          toast(res.ok ? "Parol oʻzgartirildi" : res.error, res.ok ? "success" : "error");
        }}
      >
        Saqlash
      </Button>
    </section>
  );
}

function AdminTelegramSection({ linked }: { linked: boolean }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [opened, setOpened] = useState(false);
  return (
    <section className="card space-y-3 p-5">
      <h2 className="flex items-center gap-2 font-semibold text-ink">
        <ShieldCheck className="size-4 text-brand-500" /> Admin panelni botda ochish
      </h2>
      {linked ? (
        <>
          <p className="rounded-xl bg-success-50 px-3 py-2.5 text-sm text-success-600">
            Telegram akkauntingiz bogʻlangan. Botda <b>“🛠 Admin panel”</b> tugmasi yoki <b>/admin</b> buyrugʻi panelni parolsiz ochadi.
          </p>
          <Button
            variant="outline"
            block
            loading={busy}
            onClick={async () => {
              if (!window.confirm("Telegram akkauntni admin paneldan uzasizmi?")) return;
              setBusy(true);
              const res = await unlinkAdminTelegramAction();
              setBusy(false);
              toast(res.ok ? "Telegram uzildi" : res.error, res.ok ? "success" : "error");
            }}
          >
            Uzish
          </Button>
        </>
      ) : (
        <>
          <p className="text-sm text-ink-soft">
            Telegram akkauntingizni bogʻlang — keyin admin panel botning oʻzida, parolsiz ochiladi. Havola 15 daqiqa amal qiladi.
          </p>
          <Button
            block
            loading={busy}
            onClick={async () => {
              setBusy(true);
              const res = await createAdminTelegramLinkAction();
              setBusy(false);
              if (!res.ok) return toast(res.error, "error");
              window.open(res.data.url, "_blank", "noopener");
              setOpened(true);
            }}
          >
            <Send /> Telegram akkauntni bogʻlash
          </Button>
          {opened ? <p className="text-xs text-muted">Botda “Start” ni bosing, soʻng bu sahifani yangilang.</p> : null}
        </>
      )}
    </section>
  );
}
