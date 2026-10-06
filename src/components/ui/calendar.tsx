"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { addMonths, daysOfMonth, todayKey, weekdayOf } from "@/lib/time";
import { cn } from "@/lib/utils";

export function MonthCalendar({
  monthKey,
  onMonthChange,
  selected,
  onSelect,
  available,
  loading,
  minMonth,
  maxMonth,
}: {
  monthKey: string;
  onMonthChange: (monthKey: string) => void;
  selected: string | null;
  onSelect: (dateKey: string) => void;
  /** Selectable dates; everything else is disabled. */
  available: Set<string>;
  loading?: boolean;
  minMonth?: string;
  maxMonth?: string;
}) {
  const { t } = useI18n();
  const days = daysOfMonth(monthKey);
  const lead = weekdayOf(days[0]) - 1;
  const today = todayKey();
  const [y, m] = monthKey.split("-").map(Number);
  const canPrev = !minMonth || monthKey > minMonth;
  const canNext = !maxMonth || monthKey < maxMonth;

  return (
    <div className="select-none">
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onMonthChange(addMonths(monthKey, -1))}
          disabled={!canPrev}
          className="flex size-9 items-center justify-center rounded-xl text-ink-soft hover:bg-brand-50 disabled:opacity-30"
          aria-label="Previous month"
        >
          <ChevronLeft className="size-5" />
        </button>
        <p className="font-semibold text-ink">
          {t.calendar.months[m - 1]} {y}
        </p>
        <button
          type="button"
          onClick={() => onMonthChange(addMonths(monthKey, 1))}
          disabled={!canNext}
          className="flex size-9 items-center justify-center rounded-xl text-ink-soft hover:bg-brand-50 disabled:opacity-30"
          aria-label="Next month"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted">
        {t.calendar.weekdaysShort.map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>
      <div className={cn("mt-1 grid grid-cols-7 gap-1 transition-opacity", loading && "opacity-50")}>
        {Array.from({ length: lead }, (_, i) => (
          <div key={`lead-${i}`} />
        ))}
        {days.map((day) => {
          const isAvailable = available.has(day);
          const isSelected = selected === day;
          return (
            <button
              key={day}
              type="button"
              disabled={!isAvailable || loading}
              onClick={() => onSelect(day)}
              className={cn(
                "relative mx-auto flex aspect-square w-full max-w-11 items-center justify-center rounded-xl text-sm transition-colors",
                isSelected
                  ? "bg-brand-500 font-semibold text-white shadow-[0_6px_14px_rgb(47_107_255/0.35)]"
                  : isAvailable
                    ? "font-medium text-ink hover:bg-brand-50"
                    : "text-muted/40",
              )}
            >
              {Number(day.slice(8))}
              {day === today && !isSelected ? <span className="absolute bottom-1 size-1 rounded-full bg-brand-500" /> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
