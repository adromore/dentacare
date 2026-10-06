import Link from "next/link";
import { cn } from "@/lib/utils";
import { Img } from "@/components/ui/misc";

export function Logo({ name, href = "/", className }: { name: string; href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2 font-bold text-ink", className)}>
      <span className="flex size-9 items-center justify-center rounded-xl bg-white shadow-card">
        <Img src="/illustrations/tooth-mark.svg" alt="" className="size-7" loading="eager" />
      </span>
      <span className="text-lg tracking-tight">{name}</span>
    </Link>
  );
}
