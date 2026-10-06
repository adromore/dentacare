import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** "4500000" → "4 500 000" (non-breaking spaces) */
export function formatNumber(value: number): string {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

export function initials(name: string): string {
  return name
    .replace(/^Dr\.?\s*/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Built-in SVG illustrations are shown whole ("contain"); photos fill their box ("cover"). */
export function isIllustration(url: string | null | undefined) {
  return Boolean(url && /\.svg($|\?)/i.test(url));
}

/** Unsplash photo URL sized for our cards. */
export function unsplashPhoto(id: string, w = 800, h = 600) {
  return `https://images.unsplash.com/${id}?w=${w}&h=${h}&fit=crop&q=80&auto=format`;
}
