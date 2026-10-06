"use client";

// Browser → /api client. In the Mini App every request carries the signed
// Telegram initData; on the web, cookies identify the visitor.

let authHeader: string | null = null;

export function setAuthHeader(value: string | null) {
  authHeader = value;
}

export class ApiError extends Error {
  constructor(
    public code: string,
    public status: number,
  ) {
    super(code);
  }
}

export async function api<T = unknown>(path: string, init: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  const res = await fetch(path, {
    method: init.method ?? (init.body ? "POST" : "GET"),
    headers: {
      ...(init.body ? { "content-type": "application/json" } : {}),
      ...(authHeader ? { authorization: authHeader } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
    signal: init.signal,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError((data as { error?: string }).error ?? "GENERIC", res.status);
  return data as T;
}
