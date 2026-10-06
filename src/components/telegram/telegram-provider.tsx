"use client";

import Script from "next/script";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { setAuthHeader } from "@/lib/api-client";
import { useI18n } from "@/i18n/client";

type WebAppUser = {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  photo_url?: string;
  allows_write_to_pm?: boolean;
};

type ContactResult = { response?: string; responseUnsafe?: { contact?: { phone_number?: string; user_id?: number } } };

export type TelegramWebApp = {
  initData: string;
  initDataUnsafe: { user?: WebAppUser; start_param?: string };
  version: string;
  platform: string;
  ready(): void;
  expand(): void;
  close(): void;
  isVersionAtLeast(version: string): boolean;
  setHeaderColor(color: string): void;
  setBackgroundColor(color: string): void;
  setBottomBarColor?(color: string): void;
  disableVerticalSwipes?(): void;
  BackButton: { show(): void; hide(): void; onClick(cb: () => void): void; offClick(cb: () => void): void };
  HapticFeedback?: {
    impactOccurred(style: "light" | "medium" | "heavy" | "rigid" | "soft"): void;
    notificationOccurred(type: "error" | "success" | "warning"): void;
    selectionChanged(): void;
  };
  requestContact(cb?: (sent: boolean, result?: ContactResult) => void): void;
  requestWriteAccess(cb?: (granted: boolean) => void): void;
  openTelegramLink(url: string): void;
  openLink(url: string): void;
};

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
  }
}

export type MiniUser = {
  id: string;
  firstName: string;
  lastName?: string;
  username?: string;
  languageCode?: string;
  photoUrl?: string;
  allowsWriteToPm?: boolean;
};

type TelegramState = {
  /** Auth is set up; API calls can start. */
  ready: boolean;
  isTelegram: boolean;
  /** Local development without Telegram (fake user). */
  isDev: boolean;
  webApp: TelegramWebApp | null;
  user: MiniUser | null;
  haptic: (kind?: "light" | "success" | "error") => void;
  setWriteAccess: (allowed: boolean) => void;
};

const noop = () => {};
const WEB_STATE: TelegramState = {
  ready: true,
  isTelegram: false,
  isDev: false,
  webApp: null,
  user: null,
  haptic: noop,
  setWriteAccess: noop,
};

const TelegramContext = createContext<TelegramState>(WEB_STATE);

const BRAND_BG = "#f4f8ff";

export function TelegramProvider({ children, devUser }: { children: React.ReactNode; devUser: MiniUser | null }) {
  const [state, setState] = useState<Omit<TelegramState, "haptic" | "setWriteAccess">>({
    ready: false,
    isTelegram: false,
    isDev: false,
    webApp: null,
    user: null,
  });
  const { locale, setLocale } = useI18n();
  const initialized = useRef(false);

  const init = useCallback(() => {
    if (initialized.current) return;
    initialized.current = true;
    const wa = window.Telegram?.WebApp;
    if (wa?.initData) {
      wa.ready();
      wa.expand();
      try {
        wa.setHeaderColor(BRAND_BG);
        wa.setBackgroundColor(BRAND_BG);
        wa.setBottomBarColor?.("#ffffff");
        wa.disableVerticalSwipes?.();
      } catch {
        // older clients
      }
      setAuthHeader(`tma ${wa.initData}`);
      const u = wa.initDataUnsafe.user;
      const user: MiniUser | null = u
        ? {
            id: String(u.id),
            firstName: u.first_name,
            lastName: u.last_name,
            username: u.username,
            languageCode: u.language_code,
            photoUrl: u.photo_url,
            allowsWriteToPm: u.allows_write_to_pm,
          }
        : null;
      // First launch: follow the Telegram app language.
      if (!document.cookie.includes("locale=") && u?.language_code === "ru" && locale !== "ru") setLocale("ru");
      setState({ ready: true, isTelegram: true, isDev: false, webApp: wa, user });
    } else if (devUser) {
      setAuthHeader(`dev ${encodeURIComponent(JSON.stringify(devUser))}`);
      setState({ ready: true, isTelegram: false, isDev: true, webApp: null, user: devUser });
    } else {
      setState({ ready: true, isTelegram: false, isDev: false, webApp: null, user: null });
    }
  }, [devUser, locale, setLocale]);

  useEffect(() => {
    // Script may already be loaded (client-side navigation back into /tg).
    const now = window.Telegram?.WebApp ? setTimeout(init, 0) : undefined;
    // Launched by Telegram (launch params in the hash): always wait for the SDK.
    const fallback = window.location.hash.includes("tgWebAppData") ? undefined : setTimeout(init, 1500);
    return () => {
      clearTimeout(now);
      clearTimeout(fallback);
    };
  }, [init]);

  const haptic = useCallback(
    (kind: "light" | "success" | "error" = "light") => {
      const h = state.webApp?.HapticFeedback;
      if (!h) return;
      if (kind === "light") h.impactOccurred("light");
      else h.notificationOccurred(kind);
    },
    [state.webApp],
  );

  const setWriteAccess = useCallback((allowed: boolean) => {
    setState((s) => (s.user ? { ...s, user: { ...s.user, allowsWriteToPm: allowed } } : s));
  }, []);

  return (
    <TelegramContext.Provider value={{ ...state, haptic, setWriteAccess }}>
      <Script src="https://telegram.org/js/telegram-web-app.js" strategy="afterInteractive" onReady={init} onError={init} />
      {children}
    </TelegramContext.Provider>
  );
}

export function useTelegram() {
  return useContext(TelegramContext);
}
