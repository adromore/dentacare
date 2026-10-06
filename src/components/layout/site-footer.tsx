import Link from "next/link";
import { Clock, MapPin, Phone, Send } from "lucide-react";
import type { Dict } from "@/i18n/dictionaries";
import type { ClinicInfo } from "@/server/settings";
import { formatPhone } from "@/lib/phone";
import { Logo } from "./logo";

export function SiteFooter({ clinic, t }: { clinic: ClinicInfo; t: Dict }) {
  const links = [
    { href: "/services", label: t.nav.services },
    { href: "/doctors", label: t.nav.doctors },
    { href: "/prices", label: t.nav.prices },
    { href: "/about", label: t.nav.about },
    { href: "/contact", label: t.nav.contact },
    { href: "/booking", label: t.home.book },
  ];
  return (
    <footer className="mt-16 border-t border-line bg-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <Logo name={clinic.name} />
          <p className="mt-3 max-w-sm text-sm text-muted">{t.footer.tagline}</p>
          {clinic.telegramUsername ? (
            <a
              href={`https://t.me/${clinic.telegramUsername}`}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-600 hover:bg-brand-100"
            >
              <Send className="size-4" /> @{clinic.telegramUsername}
            </a>
          ) : null}
        </div>
        <nav className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-1">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="text-ink-soft hover:text-brand-600">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="space-y-3 text-sm text-ink-soft">
          <p className="flex gap-2">
            <MapPin className="size-4 shrink-0 text-brand-500" /> {clinic.address}
          </p>
          <a href={`tel:${clinic.phone}`} className="flex gap-2 hover:text-brand-600">
            <Phone className="size-4 shrink-0 text-brand-500" /> {formatPhone(clinic.phone)}
          </a>
          <p className="flex gap-2">
            <Clock className="size-4 shrink-0 text-brand-500" /> {clinic.workingHours}
          </p>
        </div>
      </div>
      <div className="border-t border-line py-5 text-center text-xs text-muted">{t.footer.rights(new Date().getFullYear(), clinic.name)}</div>
    </footer>
  );
}
