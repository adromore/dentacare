"use client";

import { createContext, useCallback, useContext, useMemo } from "react";
import { useRouter } from "next/navigation";
import { dictionaries, type Dict, type Locale } from "./dictionaries";

type I18nValue = { locale: Locale; t: Dict; setLocale: (locale: Locale) => void };

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const router = useRouter();
  const setLocale = useCallback(
    (next: Locale) => {
      // SameSite=None lets the cookie survive inside the Telegram Web iframe (HTTPS only).
      const attrs = location.protocol === "https:" ? "; samesite=none; secure" : "; samesite=lax";
      document.cookie = `locale=${next}; path=/; max-age=31536000${attrs}`;
      router.refresh();
    },
    [router],
  );
  const value = useMemo(() => ({ locale, t: dictionaries[locale], setLocale }), [locale, setLocale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
