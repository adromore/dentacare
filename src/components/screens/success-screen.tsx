import type { ReactNode } from "react";
import { Img } from "@/components/ui/misc";

export function SuccessScreen({
  title,
  text,
  rows,
  children,
}: {
  title: string;
  text?: string;
  rows?: { label: string; value: ReactNode; icon?: ReactNode }[];
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-1 pt-4 text-center">
      <Img src="/illustrations/success.svg" alt="" className="size-44 animate-pop" loading="eager" />
      <h1 className="mt-2 text-2xl font-bold text-ink">{title}</h1>
      {text ? <p className="mt-2 max-w-sm text-[15px] text-muted">{text}</p> : null}
      {rows?.length ? (
        <div className="card mt-6 w-full divide-y divide-line text-left">
          {rows.map((r) => (
            <div key={r.label} className="flex items-center gap-3 px-4 py-3.5">
              {r.icon ? <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500 [&_svg]:size-5">{r.icon}</span> : null}
              <div className="min-w-0">
                <p className="text-xs text-muted">{r.label}</p>
                <p className="truncate font-semibold text-ink">{r.value}</p>
              </div>
            </div>
          ))}
        </div>
      ) : null}
      {children ? <div className="mt-6 w-full space-y-3">{children}</div> : null}
    </div>
  );
}
