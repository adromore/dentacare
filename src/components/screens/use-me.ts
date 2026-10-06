"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { useTelegram } from "@/components/telegram/telegram-provider";

export type Me = {
  via: "miniapp" | "web";
  telegram: { id: string; firstName: string; lastName?: string; username?: string; photoUrl?: string } | null;
  client: { name: string; phone: string } | null;
  bot: { username: string; configured: boolean };
};

/** Current visitor (after Telegram auth is ready). */
export function useMe() {
  const { ready } = useTelegram();
  const [me, setMe] = useState<Me | null>(null);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!ready) return;
    const ctrl = new AbortController();
    api<Me>("/api/me", { signal: ctrl.signal })
      .then(setMe)
      .catch(() => {});
    return () => ctrl.abort();
  }, [ready, version]);
  return { me, reload: () => setVersion((v) => v + 1) };
}

const CONTACT_KEY = "dc_contact";
export type SavedContact = { name: string; phone: string; telegram: string };

export function loadSavedContact(): Partial<SavedContact> {
  try {
    return JSON.parse(localStorage.getItem(CONTACT_KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function saveContact(contact: SavedContact) {
  try {
    localStorage.setItem(CONTACT_KEY, JSON.stringify(contact));
  } catch {
    // private mode
  }
}
