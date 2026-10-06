"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck2, CircleUserRound, House, LayoutGrid, Stethoscope } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

// Flows with their own sticky action bar.
const HIDDEN_ON = [/^\/booking/, /^\/consultation/, /^\/services\/./, /^\/login/];

export function BottomNav({ base, className }: { base: string; className?: string }) {
  const pathname = usePathname();
  const { t } = useI18n();
  const rel = pathname.slice(base.length) || "/";
  if (HIDDEN_ON.some((p) => p.test(rel))) return null;

  const items = [
    { href: "/", label: t.nav.home, icon: House, match: (p: string) => p === "/" },
    { href: "/services", label: t.nav.services, icon: LayoutGrid, match: (p: string) => p.startsWith("/services") },
    { href: "/doctors", label: t.nav.doctors, icon: Stethoscope, match: (p: string) => p.startsWith("/doctors") },
    { href: "/my", label: t.nav.myAppointments, icon: CalendarCheck2, match: (p: string) => p.startsWith("/my") },
    { href: "/profile", label: t.nav.profile, icon: CircleUserRound, match: (p: string) => p.startsWith("/profile") },
  ];

  return (
    <div className={className}>
      {/* Reserves space so content never hides behind the fixed bar */}
      <div aria-hidden className="h-[calc(68px+env(safe-area-inset-bottom))]" />
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 shadow-nav backdrop-blur">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {items.map((item) => {
            const active = item.match(rel);
            return (
              <Link
                key={item.href}
                href={`${base}${item.href === "/" ? "" : item.href}` || "/"}
                className={cn(
                  "flex flex-col items-center gap-1 pt-2.5 pb-2 text-[11px] font-medium transition-colors",
                  active ? "text-brand-500" : "text-muted hover:text-ink-soft",
                )}
              >
                <item.icon className={cn("size-[22px]", active && "stroke-[2.25]")} />
                <span className="max-w-full truncate px-0.5">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
