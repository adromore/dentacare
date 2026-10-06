"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Send } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { Button, buttonClass } from "@/components/ui/button";
import { Img } from "@/components/ui/misc";
import { Spinner } from "@/components/ui/spinner";
import { ApiError, api } from "@/lib/api-client";

type State = "loading" | "ready" | "waiting" | "ok" | "expired" | "unavailable";

/** "Login with Telegram" via a bot deep link; the page polls until the bot confirms. */
export function TelegramLogin({ next }: { next: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [state, setState] = useState<State>("loading");
  const [link, setLink] = useState<{ token: string; url: string } | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const start = useCallback(async () => {
    setState("loading");
    try {
      setLink(await api<{ token: string; url: string }>("/api/auth/telegram/start", { method: "POST" }));
      setState("ready");
    } catch (err) {
      setState(err instanceof ApiError && err.code === "NOT_CONFIGURED" ? "unavailable" : "expired");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- kick off the login token request on mount
    start();
  }, [start]);

  useEffect(() => {
    if (!link || (state !== "ready" && state !== "waiting")) return;
    timer.current = setInterval(async () => {
      try {
        const res = await api<{ status: "pending" | "ok" | "expired" }>(`/api/auth/telegram/status?token=${link.token}`);
        if (res.status === "ok") {
          setState("ok");
          router.replace(next);
          router.refresh();
        } else if (res.status === "expired") setState("expired");
      } catch {
        // keep polling
      }
    }, 2000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [link, state, next, router]);

  return (
    <div className="card p-6 text-center sm:p-8">
      <Img src="/illustrations/consultation.svg" alt="" className="mx-auto size-32" loading="eager" />
      <h1 className="mt-2 text-2xl font-bold text-ink">{t.auth.title}</h1>
      <p className="mt-2 text-[15px] text-muted">{t.auth.text}</p>

      <div className="mt-6">
        {state === "loading" ? (
          <div className="flex justify-center py-3 text-brand-500">
            <Spinner />
          </div>
        ) : state === "unavailable" ? (
          <p className="rounded-2xl bg-warning-50 px-4 py-3 text-sm text-warning-600">{t.auth.notConfigured}</p>
        ) : state === "expired" ? (
          <div className="space-y-3">
            <p className="rounded-2xl bg-danger-50 px-4 py-3 text-sm text-danger-600">{t.auth.expired}</p>
            <Button block onClick={start}>
              {t.common.retry}
            </Button>
          </div>
        ) : state === "ok" ? (
          <p className="flex items-center justify-center gap-2 font-semibold text-success-600">
            <CheckCircle2 className="size-5" /> {t.auth.success}
          </p>
        ) : link ? (
          <div className="space-y-4">
            <a
              href={link.url}
              target="_blank"
              rel="noreferrer"
              onClick={() => setState("waiting")}
              className={buttonClass({ size: "lg", block: true })}
            >
              <Send /> {t.auth.open}
            </a>
            {state === "waiting" ? (
              <p className="flex items-center justify-center gap-2 text-sm text-muted">
                <Spinner className="size-4" /> {t.auth.waiting}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
