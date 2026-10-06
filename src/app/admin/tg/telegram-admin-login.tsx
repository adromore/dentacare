"use client";

import Link from "next/link";
import Script from "next/script";
import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LockKeyhole, ShieldAlert } from "lucide-react";
import { Img } from "@/components/ui/misc";
import { Spinner } from "@/components/ui/spinner";
import { Button, buttonClass } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

type State = "loading" | "form" | "no-telegram" | "error";

/** Admin panel inside the bot: auto-login for a linked Telegram account, one-time password login otherwise. */
export function TelegramAdminLogin() {
  const router = useRouter();
  const [state, setState] = useState<State>("loading");
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const initData = useRef("");
  const started = useRef(false);

  const enter = () => {
    router.replace("/admin");
    router.refresh();
  };

  const login = useCallback(async () => {
    if (started.current) return;
    started.current = true;
    const wa = window.Telegram?.WebApp;
    if (!wa?.initData) return setState("no-telegram");
    wa.ready();
    wa.expand();
    try {
      wa.setHeaderColor("#0f1b3d");
      wa.setBackgroundColor("#f4f8ff");
    } catch {
      // older clients
    }
    initData.current = wa.initData;
    const res = await fetch("/api/admin/telegram-login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ initData: wa.initData }),
    });
    if (res.ok) return enter();
    setState(res.status === 403 ? "form" : "error");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once when the Telegram SDK is ready
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/telegram-login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ initData: initData.current, ...form }),
    });
    setBusy(false);
    if (res.ok) {
      window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred("success");
      return enter();
    }
    window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred("error");
    setError(res.status === 401 ? "Sessiya eskirgan — Mini App'ni yopib, botdan qayta oching." : "Email yoki parol notoʻgʻri");
  };

  return (
    <div className="card w-full max-w-sm p-6">
      <Script src="https://telegram.org/js/telegram-web-app.js" strategy="afterInteractive" onReady={() => void login()} onError={() => setState("no-telegram")} />
      <div className="text-center">
        <Img src="/illustrations/tooth-mark.svg" alt="" className="mx-auto size-16" loading="eager" />
        <h1 className="mt-2 text-xl font-bold text-ink">Admin panel</h1>
      </div>

      {state === "loading" ? (
        <p className="mt-4 flex items-center justify-center gap-2 text-sm text-muted">
          <Spinner className="size-4 text-brand-500" /> Telegram orqali kirilmoqda…
        </p>
      ) : state === "form" ? (
        <form onSubmit={submit} className="mt-4 space-y-4">
          <p className="rounded-xl bg-brand-50 px-3 py-2.5 text-sm text-brand-700">
            Bir marta kiring — Telegram akkauntingiz bogʻlanadi va keyingi safar panel botda parolsiz ochiladi.
          </p>
          <Field label="Email">
            {(id) => (
              <Input id={id} type="email" autoComplete="username" required value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
            )}
          </Field>
          <Field label="Parol">
            {(id) => (
              <Input
                id={id}
                type="password"
                autoComplete="current-password"
                required
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              />
            )}
          </Field>
          {error ? <p className="rounded-xl bg-danger-50 px-3 py-2 text-sm text-danger-600">{error}</p> : null}
          <Button type="submit" block size="lg" loading={busy}>
            <LockKeyhole /> Kirish
          </Button>
        </form>
      ) : (
        <>
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-warning-50 px-3 py-2.5 text-left text-sm text-warning-600">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" />
            {state === "no-telegram"
              ? "Bu sahifa bot ichida ochiladi. Brauzerda email va parol bilan kiring."
              : "Kirib boʻlmadi. Mini App'ni yopib, botdan qayta oching."}
          </p>
          <Link href="/admin/login" className={buttonClass({ variant: "outline", block: true }, "mt-4")}>
            Email va parol bilan kirish
          </Link>
        </>
      )}
    </div>
  );
}
