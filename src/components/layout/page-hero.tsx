import type { ReactNode } from "react";

/** Title block for web inner pages. */
export function PageHero({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 pb-6 sm:pt-12">
      <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{title}</h1>
      {text ? <p className="mt-2 max-w-2xl text-muted sm:text-lg">{text}</p> : null}
      {children}
    </div>
  );
}
