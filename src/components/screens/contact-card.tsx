"use client";

import type { ReactNode } from "react";
import { AtSign, Clock, MapPin, Navigation, Phone, Send } from "lucide-react";
import { useI18n } from "@/i18n/client";
import type { ClinicInfo } from "@/server/settings";
import { formatPhone } from "@/lib/phone";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ContactList({ clinic, className }: { clinic: ClinicInfo; className?: string }) {
  const { t } = useI18n();
  const rows: { icon: ReactNode; label: string; value: ReactNode }[] = [
    { icon: <MapPin />, label: t.contact.address, value: clinic.address },
    {
      icon: <Phone />,
      label: t.contact.phone,
      value: (
        <a href={`tel:${clinic.phone}`} className="hover:text-brand-600">
          {formatPhone(clinic.phone)}
        </a>
      ),
    },
    { icon: <Clock />, label: t.contact.workingHours, value: clinic.workingHours },
  ];
  if (clinic.telegramUsername) {
    rows.push({
      icon: <Send />,
      label: t.contact.telegram,
      value: (
        <a href={`https://t.me/${clinic.telegramUsername}`} target="_blank" rel="noreferrer" className="hover:text-brand-600">
          @{clinic.telegramUsername}
        </a>
      ),
    });
  }
  if (clinic.instagram) {
    rows.push({
      icon: <AtSign />,
      label: t.contact.instagram,
      value: (
        <a href={`https://instagram.com/${clinic.instagram}`} target="_blank" rel="noreferrer" className="hover:text-brand-600">
          @{clinic.instagram}
        </a>
      ),
    });
  }
  return (
    <div className={cn("space-y-4", className)}>
      {rows.map((r) => (
        <div key={r.label} className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500 [&_svg]:size-5">{r.icon}</span>
          <div className="min-w-0">
            <p className="text-xs text-muted">{r.label}</p>
            <p className="font-medium break-words text-ink">{r.value}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ContactActions({ clinic, className }: { clinic: ClinicInfo; className?: string }) {
  const { t } = useI18n();
  return (
    <div className={cn("grid grid-cols-2 gap-2", className)}>
      <a href={`tel:${clinic.phone}`} className={buttonClass({ variant: "primary", size: "md" })}>
        <Phone /> {t.contact.call}
      </a>
      {clinic.mapUrl ? (
        <a href={clinic.mapUrl} target="_blank" rel="noreferrer" className={buttonClass({ variant: "secondary", size: "md" })}>
          <Navigation /> {t.home.openMap}
        </a>
      ) : clinic.telegramUsername ? (
        <a href={`https://t.me/${clinic.telegramUsername}`} target="_blank" rel="noreferrer" className={buttonClass({ variant: "secondary", size: "md" })}>
          <Send /> {t.contact.write}
        </a>
      ) : null}
    </div>
  );
}

export function MapEmbed({ clinic, className }: { clinic: ClinicInfo; className?: string }) {
  if (!clinic.mapEmbedUrl) return null;
  return (
    <iframe
      src={clinic.mapEmbedUrl}
      title={clinic.address}
      loading="lazy"
      className={cn("h-full min-h-64 w-full rounded-[var(--radius-card)] border-0 bg-brand-50", className)}
      allowFullScreen
    />
  );
}
