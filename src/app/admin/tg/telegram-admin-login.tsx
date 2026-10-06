"use client";

import Link from "next/link";
import Script from "next/script";
import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, ShieldAlert } from "lucide-react";
import { Img } from "@/components/ui/misc";
import { Spinner } from "@/components/ui/spinner";
import { Button, buttonClass } from "@/components/ui/button";

type State = { kind: "loading" } | { kind: "denied"; telegramId: string } | { kind: "no-telegram" } | { kind: "error" };

/** Admin panel inside the bot: the Telegram user id decides — no password. */
export function TelegramAdminLogin() {
  const router = useRouter();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [copied, setCopied] = useState(false);
  const started = useRef(false);

  const login = useCallback(async () => {
    if (started.current) return;
    started.current = true;
    const wa = window.Telegram?.WebApp;
    if (!wa?.initData) return setState({ kind: "no-telegram" });
    wa.ready();
    wa.expand();
    try {
      wa.setHeaderColor("#0f1b3d");
      wa.setBackgroundColor("#f4f8ff");
    } catch {
      // older clients
    }
    const res = await fetch("/api/admin/telegram-login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ initData: wa.initData }),
    });
    if (res.ok) {
      router.replace("/admin");
      router.refresh();
      return;
    }
    const data = (await res.json().catch(() => ({}))) as { telegramId?: string };
    setState(res.status === 403 && data.telegramId ? { kind: "denied", telegramId: data.telegramId } : { kind: "error" });
  }, [router]);

  return (
    <div className="card w-full max-w-sm p-6 text-center">
      <Script src="https://telegram.org/js/telegram-web-app.js" strategy="afterInteractive" onReady={() => void login()} onError={() => setState({ kind: "no-telegram" })} />
      <Img src="/illustrations/tooth-mark.svg" alt="" className="mx-auto size-16" loading="eager" />
      <h1 className="mt-2 text-xl font-bold text-ink">Admin panel</h1>

      {state.kind === "loading" ? (
        <p className="mt-4 flex items-center justify-center gap-2 text-sm text-muted">
          <Spinner className="size-4 text-brand-500" /> Telegram orqali tekshirilmoqda…
        </p>
      ) : state.kind === "denied" ? (
        <div className="mt-4 space-y-4 text-left">
          <p className="flex items-start gap-2 rounded-xl bg-warning-50 px-3 py-2.5 text-sm text-warning-600">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" />
            Sizda admin panelga ruxsat yoʻq. Klinika administratori sizning Telegram IDʼingizni Sozlamalar → Adminlar boʻlimiga qoʻshishi kerak.
          </p>
          <div className="rounded-2xl bg-canvas p-4 text-center">
            <p className="text-xs text-muted">Sizning Telegram ID</p>
            <p className="mt-1 font-mono text-2xl font-bold tracking-wider text-ink">{state.telegramId}</p>
          </div>
          <Button
            variant="secondary"
            block
            onClick={async () => {
              await navigator.clipboard?.writeText(state.telegramId).catch(() => {});
              setCopied(true);
            }}
          >
            <Copy /> {copied ? "Nusxa olindi" : "ID'dan nusxa olish"}
          </Button>
        </div>
      ) : (
        <>
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-warning-50 px-3 py-2.5 text-left text-sm text-warning-600">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" />
            {state.kind === "no-telegram"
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
