import type { Metadata } from "next";
import { TelegramProvider, type MiniUser } from "@/components/telegram/telegram-provider";
import { BottomNav } from "@/components/layout/bottom-nav";
import { devTelegramAuthEnabled } from "@/server/auth/viewer";

export const metadata: Metadata = {
  title: "Mini App",
  robots: { index: false, follow: false },
};

// Fake Telegram user for opening /tg in a normal browser during development (DEV_TELEGRAM_AUTH=1).
const DEV_USER: MiniUser = {
  id: "100000001",
  firstName: "Ali",
  lastName: "Karimov",
  username: "alikarimov",
  languageCode: "uz",
  allowsWriteToPm: true,
};

export default function MiniAppLayout({ children }: LayoutProps<"/tg">) {
  return (
    <TelegramProvider devUser={devTelegramAuthEnabled() ? DEV_USER : null}>
      <div className="mx-auto min-h-dvh max-w-md bg-canvas">
        {children}
        <BottomNav base="/tg" />
      </div>
    </TelegramProvider>
  );
}
