"use client";

import { useI18n } from "@/i18n/client";
import { useTelegram } from "@/components/telegram/telegram-provider";

/** "Assalomu alaykum, Ali! 👋" with the Telegram first name, if known. */
export function MiniGreeting({ className }: { className?: string }) {
  const { t } = useI18n();
  const { user } = useTelegram();
  return <p className={className}>{user?.firstName ? t.home.hello(user.firstName) : t.home.helloGuest}</p>;
}
