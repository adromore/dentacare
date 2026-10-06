import type { ComponentProps, ReactNode } from "react";
import { Star } from "lucide-react";
import { cn, initials, isIllustration } from "@/lib/utils";

/** Plain <img>: remote photos (Unsplash, Supabase Storage) and local SVGs; no optimizer needed. */
export function Img({ alt, className, ...props }: ComponentProps<"img">) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img alt={alt ?? ""} loading="lazy" decoding="async" className={className} {...props} />;
}

/** Service/hero picture: photos fill the box, built-in SVG illustrations sit on a soft blue backdrop. */
export function Picture({
  src,
  alt = "",
  className,
  eager,
}: {
  src: string | null | undefined;
  alt?: string;
  className?: string;
  eager?: boolean;
}) {
  const illustration = isIllustration(src);
  return (
    <div className={cn("overflow-hidden bg-gradient-to-b from-brand-50 to-brand-100/60", className)}>
      {src ? (
        <Img
          src={src}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          className={cn("size-full", illustration ? "object-contain p-[8%]" : "object-cover")}
        />
      ) : null}
    </div>
  );
}

export function Avatar({ src, name, className }: { src?: string | null; name: string; className?: string }) {
  if (src) return <Img src={src} alt={name} className={cn("size-14 shrink-0 rounded-2xl bg-brand-50 object-cover", className)} />;
  return (
    <div
      className={cn(
        "flex size-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-300 to-brand-600 font-bold text-white",
        className,
      )}
    >
      {initials(name) || "?"}
    </div>
  );
}

export function Rating({ value, reviews, className }: { value: number; reviews?: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-sm", className)}>
      <Star className="size-4 fill-amber-400 text-amber-400" />
      <span className="font-semibold text-ink">{value.toFixed(1)}</span>
      {reviews ? <span className="text-muted">({reviews})</span> : null}
    </span>
  );
}

const STATUS_STYLES: Record<string, string> = {
  NEW: "bg-warning-50 text-warning-600",
  CONFIRMED: "bg-success-50 text-success-600",
  COMPLETED: "bg-brand-50 text-brand-600",
  CANCELLED: "bg-danger-50 text-danger-600",
  NO_SHOW: "bg-slate-100 text-slate-500",
};

export function StatusBadge({ status, label, className }: { status: string; label: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap", STATUS_STYLES[status], className)}>
      {label}
    </span>
  );
}

export function EmptyState({
  icon,
  title,
  text,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  text?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-10 text-center", className)}>
      {icon ? <div className="mb-4 flex size-16 items-center justify-center rounded-3xl bg-brand-50 text-brand-500 [&_svg]:size-8">{icon}</div> : null}
      <p className="font-semibold text-ink">{title}</p>
      {text ? <p className="mt-1 max-w-xs text-sm text-muted">{text}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("card", className)} {...props} />;
}

export function SectionTitle({ title, action, className }: { title: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-3 flex items-center justify-between gap-3", className)}>
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      {action}
    </div>
  );
}
