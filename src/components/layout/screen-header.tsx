"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { useTelegram } from "@/components/telegram/telegram-provider";
import { cn } from "@/lib/utils";

/** Registers Telegram's native BackButton while mounted. */
export function useTelegramBack(handler: (() => void) | null) {
  const { webApp } = useTelegram();
  const ref = useRef(handler);
  useEffect(() => {
    ref.current = handler;
  });
  const enabled = Boolean(handler);
  useEffect(() => {
    if (!webApp || !enabled) return;
    const cb = () => ref.current?.();
    webApp.BackButton.onClick(cb);
    webApp.BackButton.show();
    return () => {
      webApp.BackButton.offClick(cb);
      webApp.BackButton.hide();
    };
  }, [webApp, enabled]);
}

/** Mobile page header. Inside Telegram the native back button replaces the arrow. */
export function ScreenHeader({
  title,
  backHref,
  onBack,
  right,
  className,
}: {
  title: ReactNode;
  backHref?: string;
  onBack?: () => void;
  right?: ReactNode;
  className?: string;
}) {
  const router = useRouter();
  const { isTelegram } = useTelegram();
  const hasBack = Boolean(onBack || backHref);
  const goBack = () => (onBack ? onBack() : backHref ? router.push(backHref) : router.back());
  useTelegramBack(hasBack ? goBack : null);

  return (
    <div className={cn("flex min-h-12 items-center gap-2", className)}>
      {hasBack && !isTelegram ? (
        <button
          type="button"
          onClick={goBack}
          className="-ml-2 flex size-10 items-center justify-center rounded-xl text-ink hover:bg-white"
          aria-label="Back"
        >
          <ChevronLeft className="size-6" />
        </button>
      ) : null}
      <h1 className="min-w-0 flex-1 truncate text-xl font-bold text-ink">{title}</h1>
      {right}
    </div>
  );
}
