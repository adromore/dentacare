import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { TelegramLogin } from "./telegram-login";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.auth.title, robots: { index: false } };
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  // Only same-site relative paths.
  const target = typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/my";
  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:py-16">
      <TelegramLogin next={target} />
    </div>
  );
}
