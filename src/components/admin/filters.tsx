"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Search } from "lucide-react";
import { Input, Select } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

/** Updates URL search params (the server page re-renders with the new filter). */
export function useFilterParams() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    if (!("page" in patch)) next.delete("page");
    next.delete("id");
    startTransition(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }));
  };
  return { params, set, pending };
}

export function FilterChips({
  name,
  options,
  value,
}: {
  name: string;
  options: { value: string; label: string; count?: number }[];
  value: string;
}) {
  const { set } = useFilterParams();
  return (
    <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => set({ [name]: o.value || null })}
          className={cn(
            "h-9 shrink-0 rounded-full px-3.5 text-sm font-medium transition-colors",
            value === o.value ? "bg-brand-500 text-white" : "bg-white text-ink-soft shadow-card hover:text-brand-600",
          )}
        >
          {o.label}
          {o.count !== undefined ? <span className="ml-1 opacity-70">{o.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function FilterSelect({ name, value, options, className }: { name: string; value: string; options: { value: string; label: string }[]; className?: string }) {
  const { set } = useFilterParams();
  return (
    <Select value={value} onChange={(e) => set({ [name]: e.target.value || null })} className={cn("h-10 w-auto min-w-40", className)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </Select>
  );
}

export function SearchBox({ name = "q", placeholder }: { name?: string; placeholder: string }) {
  const { params, set, pending } = useFilterParams();
  const [value, setValue] = useState(params.get(name) ?? "");
  useEffect(() => {
    const current = params.get(name) ?? "";
    if (value === current) return;
    const timer = setTimeout(() => set({ [name]: value || null }), 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- debounce on input only
  }, [value]);
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
      <Input value={value} onChange={(e) => setValue(e.target.value)} placeholder={placeholder} className="h-10 pl-10" />
      {pending ? <Spinner className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-brand-500" /> : null}
    </div>
  );
}

export function Pager({ page, total, pageSize }: { page: number; total: number; pageSize: number }) {
  const { set } = useFilterParams();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-between text-sm text-muted">
      <span>
        Jami: {total} · {page}/{pages}-sahifa
      </span>
      <div className="flex gap-2">
        <button disabled={page <= 1} onClick={() => set({ page: String(page - 1) })} className="rounded-xl bg-white px-3 py-2 shadow-card disabled:opacity-40">
          ← Oldingi
        </button>
        <button disabled={page >= pages} onClick={() => set({ page: String(page + 1) })} className="rounded-xl bg-white px-3 py-2 shadow-card disabled:opacity-40">
          Keyingi →
        </button>
      </div>
    </div>
  );
}
