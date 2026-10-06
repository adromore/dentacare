"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Bell, CalendarCheck2, Check, ChevronRight, Globe, Info, LogIn, LogOut, PhoneCall } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { LOCALES, type Locale } from "@/i18n/dictionaries";
import { useTelegram } from "@/components/telegram/telegram-provider";
import { ScreenHeader } from "@/components/layout/screen-header";
import { Button, ButtonLink } from "@/components/ui/button";
import { Avatar } from "@/components/ui/misc";
import { Sheet } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/spinner";
import { api } from "@/lib/api-client";
import { formatPhone } from "@/lib/phone";
import { cn } from "@/lib/utils";
import { useMe } from "./use-me";

export const LANGUAGE_NAMES: Record<Locale, string> = { uz: "Oʻzbekcha", ru: "Русский", en: "English" };

export function LanguageOptions({ onDone }: { onDone?: () => void }) {
  const { locale, setLocale } = useI18n();
  return (
    <div className="space-y-2">
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => {
            setLocale(l);
            onDone?.();
          }}
          className={cn(
            "flex w-full items-center justify-between rounded-2xl border px-4 py-3.5 text-left font-medium transition-colors",
            l === locale ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line text-ink hover:bg-canvas",
          )}
        >
          {LANGUAGE_NAMES[l]}
          {l === locale ? <Check className="size-5" /> : null}
        </button>
      ))}
    </div>
  );
}

export function ProfileScreen({ base, aboutHref, contactHref }: { base: string; aboutHref: string; contactHref: string }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const tg = useTelegram();
  const { me, reload } = useMe();
  const [sheet, setSheet] = useState<"lang" | "notify" | null>(null);

  const isWeb = !tg.isTelegram && !tg.isDev;
  const loggedIn = Boolean(me?.telegram);
  const name = me?.client?.name || (me?.telegram ? [me.telegram.firstName, me.telegram.lastName].filter(Boolean).join(" ") : "") || t.profile.guest;
  const subtitle = me?.client?.phone ? formatPhone(me.client.phone) : me?.telegram?.username ? `@${me.telegram.username}` : null;
  const photo = tg.user?.photoUrl ?? me?.telegram?.photoUrl ?? null;
  const notificationsOn = tg.isTelegram ? Boolean(tg.user?.allowsWriteToPm) : tg.isDev || loggedIn;

  const logout = async () => {
    await api("/api/auth/logout", { method: "POST" });
    reload();
    router.refresh();
  };

  return (
    <div className="px-4 pt-2 pb-6">
      <ScreenHeader title={t.profile.title} />

      <div className="card mt-2 flex flex-col items-center p-6 text-center">
        {me ? (
          <>
            <Avatar src={photo} name={name} className="size-20 rounded-full text-2xl" />
            <p className="mt-3 text-lg font-bold text-ink">{name}</p>
            {subtitle ? <p className="text-sm text-muted">{subtitle}</p> : null}
            {isWeb && !loggedIn ? (
              <div className="mt-4 w-full">
                <ButtonLink href={`/login?next=${encodeURIComponent(`${base}/profile`)}`} block>
                  <LogIn /> {t.profile.login}
                </ButtonLink>
                <p className="mt-2 text-xs text-muted">{t.profile.loginHint}</p>
              </div>
            ) : null}
          </>
        ) : (
          <>
            <Skeleton className="size-20 rounded-full" />
            <Skeleton className="mt-3 h-5 w-40" />
          </>
        )}
      </div>

      <div className="card mt-4 divide-y divide-line overflow-hidden">
        <MenuItem icon={<CalendarCheck2 />} label={t.profile.menu.myAppointments} href={`${base}/my`} />
        <MenuItem
          icon={<Bell />}
          label={t.profile.menu.notifications}
          value={notificationsOn ? "✓" : undefined}
          onClick={() => setSheet("notify")}
        />
        <MenuItem icon={<Globe />} label={t.profile.menu.language} value={LANGUAGE_NAMES[locale]} onClick={() => setSheet("lang")} />
        <MenuItem icon={<Info />} label={t.profile.menu.about} href={aboutHref} />
        <MenuItem icon={<PhoneCall />} label={t.profile.menu.contact} href={contactHref} />
        {isWeb && loggedIn ? <MenuItem icon={<LogOut />} label={t.profile.logout} onClick={logout} danger /> : null}
      </div>

      <Sheet open={sheet === "lang"} onClose={() => setSheet(null)} title={t.profile.languageTitle} size="sm">
        <LanguageOptions onDone={() => setSheet(null)} />
      </Sheet>

      <Sheet open={sheet === "notify"} onClose={() => setSheet(null)} title={t.profile.notificationsTitle} size="sm">
        <p className="text-[15px] text-ink-soft">{t.profile.notificationsText}</p>
        <div
          className={cn(
            "mt-4 rounded-2xl px-4 py-3 text-sm font-medium",
            notificationsOn ? "bg-success-50 text-success-600" : "bg-warning-50 text-warning-600",
          )}
        >
          {notificationsOn ? t.profile.notificationsOn : isWeb ? t.profile.notificationsWeb : t.profile.notificationsOff}
        </div>
        {!notificationsOn && tg.webApp ? (
          <Button
            className="mt-4"
            block
            onClick={() =>
              tg.webApp?.requestWriteAccess((granted) => {
                if (granted) tg.setWriteAccess(true);
              })
            }
          >
            {t.profile.notificationsAllow}
          </Button>
        ) : null}
        {!notificationsOn && isWeb && me?.bot.configured ? (
          <ButtonLink href={`/login?next=${encodeURIComponent(`${base}/profile`)}`} className="mt-4" block>
            <LogIn /> {t.profile.login}
          </ButtonLink>
        ) : null}
      </Sheet>
    </div>
  );
}

function MenuItem({
  icon,
  label,
  value,
  href,
  onClick,
  danger,
}: {
  icon: ReactNode;
  label: string;
  value?: string;
  href?: string;
  onClick?: () => void;
  danger?: boolean;
}) {
  const content = (
    <>
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-xl [&_svg]:size-5",
          danger ? "bg-danger-50 text-danger-600" : "bg-brand-50 text-brand-500",
        )}
      >
        {icon}
      </span>
      <span className={cn("flex-1 font-medium", danger ? "text-danger-600" : "text-ink")}>{label}</span>
      {value ? <span className="text-sm text-muted">{value}</span> : null}
      <ChevronRight className="size-5 text-muted/60" />
    </>
  );
  const cls = "flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-canvas";
  return href ? (
    <Link href={href} className={cls}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {content}
    </button>
  );
}
