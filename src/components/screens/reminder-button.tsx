"use client";

import { useState } from "react";
import { BellRing, CheckCircle2 } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useTelegram } from "@/components/telegram/telegram-provider";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api-client";
import { useMe } from "./use-me";

/**
 * Makes sure the customer can receive Telegram reminders:
 * Mini App → ask for write access; web → deep link that attaches this booking to their Telegram.
 */
export function ReminderButton({ appointmentId, consultationId }: { appointmentId?: string; consultationId?: string }) {
  const { t } = useI18n();
  const { isTelegram, isDev, webApp, user, setWriteAccess, haptic } = useTelegram();
  const { me } = useMe();
  const [busy, setBusy] = useState(false);
  const [linked, setLinked] = useState(false);

  const enabled = (isTelegram && user?.allowsWriteToPm) || isDev || linked;
  if (enabled) {
    return (
      <p className="flex items-center justify-center gap-1.5 text-sm text-success-600">
        <CheckCircle2 className="size-4" /> {t.booking.remindersOn}
      </p>
    );
  }

  if (isTelegram && webApp) {
    return (
      <Button
        variant="secondary"
        block
        onClick={() =>
          webApp.requestWriteAccess((granted) => {
            if (granted) {
              haptic("success");
              setWriteAccess(true);
            }
          })
        }
      >
        <BellRing /> {t.booking.getReminders}
      </Button>
    );
  }

  if (!me?.bot.configured) return null;
  return (
    <Button
      variant="secondary"
      block
      loading={busy}
      onClick={async () => {
        setBusy(true);
        try {
          const { url } = await api<{ url: string }>("/api/link/telegram", { body: { appointmentId, consultationId } });
          window.open(url, "_blank", "noopener");
          setLinked(true);
        } catch {
          // ignore — reminders are optional
        } finally {
          setBusy(false);
        }
      }}
    >
      <BellRing /> {t.booking.getReminders}
    </Button>
  );
}
