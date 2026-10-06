"use client";

import Link from "next/link";
import Script from "next/script";
import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { Img } from "@/components/ui/misc";
import { Spinner } from "@/components/ui/spinner";
import { buttonClass } from "@/components/ui/button";

type State = "loading" | "no-telegram" | "not-admin" | "error";

export function TelegramAdminLogin() {
  const router = useRouter();
  const [state, setState] = useState<State>("loading");
  const started = useRef(false);

  const login = useCallback(async () => {
    if (started.current) return;
    started.current = true;
    const wa = window.Telegram?.WebApp;
    if (!wa?.initData) {
      setState("no-telegram");
      return;
    }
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
    } else setState(res.status === 403 ? "not-admin" : "error");
  }, [router]);

  return (
    <div className="card w-full max-w-sm p-6 text-center">
      <Script src="https://telegram.org/js/telegram-web-app.js" strategy="afterInteractive" onReady={() => void login()} onError={() => setState("no-telegram")} />
      <Img src="/illustrations/tooth-mark.svg" alt="" className="mx-auto size-16" loading="eager" />
      <h1 className="mt-2 text-xl font-bold text-ink">Admin panel</h1>
      {state === "loading" ? (
        <p className="mt-4 flex items-center justify-center gap-2 text-sm text-muted">
          <Spinner className="size-4 text-brand-500" /> Telegram orqali kirilmoqda…
        </p>
      ) : (
        <>
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-warning-50 px-3 py-2.5 text-left text-sm text-warning-600">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" />
            {state === "not-admin"
              ? "Bu Telegram akkaunt admin sifatida bogʻlanmagan. Admin panel → Sozlamalar → “Telegram orqali kirish” boʻlimidan bogʻlang."
              : state === "no-telegram"
                ? "Bu sahifa bot ichida ochiladi. Brauzerda email va parol bilan kiring."
                : "Kirib boʻlmadi. Botdan qaytadan oching."}
          </p>
          <Link href="/admin/login" className={buttonClass({ variant: "outline", block: true }, "mt-4")}>
            Email va parol bilan kirish
          </Link>
        </>
      )}
    </div>
  );
}
