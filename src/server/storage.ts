// Image uploads: Vercel Blob or Supabase Storage when configured, local public/uploads in development.
import { randomUUID } from "node:crypto";
import { put } from "@vercel/blob";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { AppError } from "./errors";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_BYTES = 3 * 1024 * 1024;

export async function storeImage(file: File, folder: "doctors" | "services" | "misc"): Promise<string> {
  // SVG is not accepted: an uploaded SVG opened directly could run scripts on our origin.
  const ext = TYPES[file.type];
  if (!ext) throw new AppError("VALIDATION", "Faqat JPG, PNG yoki WEBP rasm");
  if (file.size > MAX_BYTES) throw new AppError("VALIDATION", "Rasm hajmi 3 MB dan oshmasin");
  const name = `${folder}/${randomUUID()}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(name, bytes, { access: "public", contentType: file.type, addRandomSuffix: false });
    return blob.url;
  }

  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "uploads";
  if (supabaseUrl && key) {
    const res = await fetch(`${supabaseUrl}/storage/v1/object/${bucket}/${name}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": file.type, "x-upsert": "true", "cache-control": "31536000" },
      body: bytes,
    });
    if (!res.ok) throw new Error(`Supabase Storage: ${res.status} ${await res.text()}`);
    return `${supabaseUrl}/storage/v1/object/public/${bucket}/${name}`;
  }

  if (process.env.NODE_ENV === "production") {
    throw new AppError("VALIDATION", "Rasm saqlash sozlanmagan (BLOB_READ_WRITE_TOKEN yoki Supabase Storage)");
  }
  const dir = path.join(process.cwd(), "public", "uploads", folder);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(process.cwd(), "public", "uploads", name), bytes);
  return `/uploads/${name}`;
}
