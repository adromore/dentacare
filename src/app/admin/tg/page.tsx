import type { Metadata } from "next";
import { TelegramAdminLogin } from "./telegram-admin-login";

export const metadata: Metadata = { title: "Admin panel", robots: { index: false } };

/** Entry point of the admin panel when opened from the bot (Telegram Mini App). */
export default function AdminTelegramEntry() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-gradient-to-br from-brand-50 to-canvas px-4">
      <TelegramAdminLogin />
    </div>
  );
}
