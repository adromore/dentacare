"use client";

import { useRef, useState } from "react";
import { ImageUp, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Img } from "@/components/ui/misc";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

const ILLUSTRATIONS = ["cleaning", "filling", "implant", "braces", "whitening", "aesthetic", "kids", "consultation", "tooth-hero"].map(
  (n) => `/illustrations/${n}.svg`,
);

/** Image picker: upload a file, paste a URL, or (services) pick a built-in illustration. */
export function ImageField({
  value,
  onChange,
  folder,
  round,
  illustrations,
}: {
  value: string;
  onChange: (url: string) => void;
  folder: "doctors" | "services";
  round?: boolean;
  illustrations?: boolean;
}) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const upload = async (file: File) => {
    setUploading(true);
    const body = new FormData();
    body.append("file", file);
    body.append("folder", folder);
    try {
      const res = await fetch("/api/admin/upload", { method: "POST", body });
      const data = (await res.json()) as { url?: string; message?: string };
      if (!res.ok || !data.url) throw new Error(data.message ?? "Yuklab boʻlmadi");
      onChange(data.url);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Yuklab boʻlmadi", "error");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4">
        <div className={cn("flex size-24 shrink-0 items-center justify-center overflow-hidden bg-brand-50", round ? "rounded-2xl" : "rounded-2xl p-2")}>
          {value ? <Img src={value} alt="" className={cn("size-full", round ? "object-cover" : "object-contain")} /> : <ImageUp className="size-8 text-brand-300" />}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" loading={uploading} onClick={() => input.current?.click()}>
            <ImageUp /> Rasm yuklash
          </Button>
          {value ? (
            <Button variant="ghost" size="sm" onClick={() => onChange("")}>
              <X /> Olib tashlash
            </Button>
          ) : null}
          <p className="w-full text-xs text-muted">JPG, PNG yoki WEBP, 3 MB gacha</p>
        </div>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload(file);
            e.target.value = "";
          }}
        />
      </div>
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder="yoki rasm havolasi (https://…)" className="h-10 text-sm" />
      {illustrations ? (
        <div className="flex flex-wrap gap-2">
          {ILLUSTRATIONS.map((src) => (
            <button
              key={src}
              type="button"
              onClick={() => onChange(src)}
              className={cn("size-12 rounded-xl border bg-white p-1", value === src ? "border-brand-500 ring-2 ring-brand-200" : "border-line hover:border-brand-300")}
              title={src}
            >
              <Img src={src} alt="" className="size-full" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
