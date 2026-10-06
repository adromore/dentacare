"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck2, Gift } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { LOCALES } from "@/i18n/dictionaries";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";

export function LanguageToggle({ className }: { className?: string }) {
  const { locale, setLocale } = useI18n();
  return (
    <div className={cn("flex rounded-xl bg-canvas p-0.5 text-xs font-semibold", className)}>
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLocale(l)}
          className={cn(
            "rounded-[10px] px-2.5 py-1.5 uppercase transition-colors",
            l === locale ? "bg-white text-brand-600 shadow-sm" : "text-muted hover:text-ink",
          )}
          aria-pressed={l === locale}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

export function SiteHeader({ clinicName }: { clinicName: string }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const links = [
    { href: "/", label: t.nav.home },
    { href: "/services", label: t.nav.services },
    { href: "/doctors", label: t.nav.doctors },
    { href: "/prices", label: t.nav.prices },
    { href: "/about", label: t.nav.about },
    { href: "/contact", label: t.nav.contact },
  ];
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
        <Logo name={clinicName} />
        <nav className="ml-6 hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "rounded-xl px-3 py-2 text-[15px] font-medium transition-colors",
                isActive(l.href) ? "bg-brand-50 text-brand-600" : "text-ink-soft hover:text-brand-600",
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <LanguageToggle />
          <Link
            href="/my"
            className="hidden size-10 items-center justify-center rounded-xl text-ink-soft hover:bg-canvas hover:text-brand-600 md:flex"
            aria-label={t.nav.myAppointments}
            title={t.nav.myAppointments}
          >
            <CalendarCheck2 className="size-5" />
          </Link>
          <ButtonLink href="/consultation" size="sm" className="hidden sm:inline-flex">
            <Gift /> {t.nav.freeConsultation}
          </ButtonLink>
          <ButtonLink href="/consultation" size="icon" className="sm:hidden" aria-label={t.nav.freeConsultation}>
            <Gift />
          </ButtonLink>
        </div>
      </div>
    </header>
  );
}
