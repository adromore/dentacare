"use client";

import { Sun, Sunrise, Sunset } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { groupSlots } from "@/lib/slots";
import { hhmmToMinutes, minutesToHHMM } from "@/lib/time";
import { cn } from "@/lib/utils";

export function TimeSlots({
  times,
  selected,
  onSelect,
}: {
  times: string[];
  selected: string | null;
  onSelect: (time: string) => void;
}) {
  const { t } = useI18n();
  const groups = groupSlots(times.map(hhmmToMinutes));
  const sections = [
    { key: "morning", label: t.booking.morning, icon: Sunrise, items: groups.morning },
    { key: "afternoon", label: t.booking.afternoon, icon: Sun, items: groups.afternoon },
    { key: "evening", label: t.booking.evening, icon: Sunset, items: groups.evening },
  ].filter((s) => s.items.length);

  return (
    <div className="space-y-4">
      {sections.map((s) => (
        <div key={s.key}>
          <p className="mb-2 flex items-center gap-1.5 text-sm font-medium text-ink-soft">
            <s.icon className="size-4 text-brand-400" />
            {s.label}
          </p>
          <div className="grid grid-cols-4 gap-2">
            {s.items.map((m) => {
              const time = minutesToHHMM(m);
              const active = selected === time;
              return (
                <button
                  key={time}
                  type="button"
                  onClick={() => onSelect(time)}
                  className={cn(
                    "h-10 rounded-xl border text-sm font-semibold transition-colors",
                    active
                      ? "border-brand-500 bg-brand-500 text-white shadow-[0_6px_14px_rgb(47_107_255/0.3)]"
                      : "border-line bg-white text-ink hover:border-brand-300 hover:bg-brand-50",
                  )}
                >
                  {time}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
