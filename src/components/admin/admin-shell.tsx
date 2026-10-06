"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  CalendarCheck2,
  CalendarDays,
  Gift,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Stethoscope,
  Syringe,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { logoutAction } from "@/app/admin/actions/auth";
import { Img } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/appointments", label: "Qabullar", icon: CalendarCheck2, badge: "appointments" as const },
  { href: "/admin/consultations", label: "Bepul konsultatsiyalar", icon: Gift, badge: "consultations" as const },
  { href: "/admin/clients", label: "Mijozlar", icon: Users },
  { href: "/admin/doctors", label: "Shifokorlar", icon: Stethoscope },
  { href: "/admin/services", label: "Xizmatlar", icon: Syringe },
  { href: "/admin/schedule", label: "Jadval", icon: CalendarDays },
  { href: "/admin/admins", label: "Adminlar", icon: UserCog },
  { href: "/admin/settings", label: "Sozlamalar", icon: Settings },
];

export function AdminShell({
  admin,
  clinicName,
  counts,
  children,
}: {
  admin: { name: string; email: string | null };
  clinicName: string;
  counts: { appointments: number; consultations: number };
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- close the drawer after navigation
    setOpen(false);
  }, [pathname]);

  const active = (href: string, exact?: boolean) => (exact ? pathname === href : pathname.startsWith(href));
  const current = NAV.find((n) => active(n.href, n.exact));

  const sidebar = (
    <div className="flex h-full flex-col bg-ink text-white">
      <div className="flex h-16 items-center gap-2.5 px-5">
        <span className="flex size-9 items-center justify-center rounded-xl bg-white">
          <Img src="/illustrations/tooth-mark.svg" alt="" className="size-7" loading="eager" />
        </span>
        <span className="text-lg font-bold">{clinicName}</span>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {NAV.map((item) => {
          const isActive = active(item.href, item.exact);
          const badge = item.badge ? counts[item.badge] : 0;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                isActive ? "bg-brand-500 text-white" : "text-white/70 hover:bg-white/10 hover:text-white",
              )}
            >
              <item.icon className="size-[18px] shrink-0" />
              <span className="flex-1">{item.label}</span>
              {badge ? (
                <span className={cn("rounded-full px-2 py-0.5 text-xs font-bold", isActive ? "bg-white text-brand-600" : "bg-warning-600 text-white")}>
                  {badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <span className="flex size-9 items-center justify-center rounded-full bg-brand-500 text-sm font-bold">
            {admin.name.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{admin.name}</p>
            <p className="truncate text-xs text-white/50">{admin.email ?? "Telegram orqali"}</p>
          </div>
          <form action={logoutAction}>
            <button className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white" title="Chiqish" aria-label="Chiqish">
              <LogOut className="size-4" />
            </button>
          </form>
        </div>
        <Link href="/" target="_blank" className="mt-1 block px-2 text-xs text-white/40 hover:text-white/70">
          Saytni ochish ↗
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar}</aside>
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 animate-fade-up">{sidebar}</aside>
          <button onClick={() => setOpen(false)} className="absolute top-4 right-4 rounded-xl bg-white p-2" aria-label="Yopish">
            <X className="size-5" />
          </button>
        </div>
      ) : null}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} className="-ml-1 rounded-xl p-2 hover:bg-canvas" aria-label="Menyu">
            <Menu className="size-5" />
          </button>
          <p className="font-semibold text-ink">{current?.label ?? "Admin"}</p>
        </header>
        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

export function AdminPageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-ink">{title}</h1>
        {subtitle ? <p className="mt-0.5 text-sm text-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
