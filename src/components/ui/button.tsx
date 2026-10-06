import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { Spinner } from "./spinner";

const variants = {
  primary:
    "bg-brand-500 text-white shadow-[0_6px_16px_rgb(47_107_255/0.28)] hover:bg-brand-600 active:bg-brand-700 disabled:shadow-none",
  secondary: "bg-brand-50 text-brand-600 hover:bg-brand-100",
  outline: "border border-line bg-white text-ink hover:border-brand-200 hover:bg-brand-50/60",
  ghost: "text-brand-600 hover:bg-brand-50",
  danger: "bg-danger-50 text-danger-600 hover:bg-danger-600 hover:text-white",
  success: "bg-success-50 text-success-600 hover:bg-success-600 hover:text-white",
  white: "bg-white text-brand-600 hover:bg-brand-50",
};

const sizes = {
  xs: "min-h-8 gap-1.5 rounded-lg px-2.5 py-1 text-xs",
  sm: "min-h-9 gap-1.5 rounded-xl px-3.5 py-1.5 text-sm",
  md: "min-h-11 gap-2 rounded-2xl px-5 py-2 text-[15px]",
  lg: "min-h-[52px] gap-2 rounded-2xl px-5 py-2.5 text-base",
  icon: "size-10 rounded-xl",
};

type Common = {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  block?: boolean;
};

const base =
  "inline-flex shrink-0 select-none items-center justify-center text-center leading-tight font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-[1.15em]";

export function buttonClass({ variant = "primary", size = "md", block }: Common = {}, className?: string) {
  return cn(base, variants[variant], sizes[size], block && "w-full", className);
}

export function Button({
  variant,
  size,
  block,
  loading,
  className,
  children,
  disabled,
  type = "button",
  ...props
}: Common & ComponentProps<"button"> & { loading?: boolean }) {
  return (
    <button type={type} className={buttonClass({ variant, size, block }, className)} disabled={disabled || loading} {...props}>
      {loading ? <Spinner className="size-4" /> : null}
      {children}
    </button>
  );
}

export function ButtonLink({ variant, size, block, className, ...props }: Common & ComponentProps<typeof Link>) {
  return <Link className={buttonClass({ variant, size, block }, className)} {...props} />;
}
