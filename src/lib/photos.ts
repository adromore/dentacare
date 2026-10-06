// Demo photography (Unsplash, free licence, hotlinked). Real clinic photos replace these from the admin panel.
import { unsplashPhoto } from "./utils";

export const PHOTOS = {
  /** Smiling patient — home hero (web + Mini App) */
  heroSmile: unsplashPhoto("photo-1758600587683-d86675a2f6e9", 900, 1000),
  heroSmileWide: unsplashPhoto("photo-1758600587683-d86675a2f6e9", 900, 640),
  /** Bright treatment room — about pages */
  clinicRoom: unsplashPhoto("photo-1704455306251-b4634215d98f", 1000, 750),
};

/** Service photos by slug (used by the seed). */
export const SERVICE_PHOTOS: Record<string, string> = {
  "tish-tozalash": unsplashPhoto("photo-1663755489920-5e09f66d011a"),
  plomba: unsplashPhoto("photo-1657470179447-0f5aa16daa91"),
  implantatsiya: unsplashPhoto("photo-1593022356769-11f762e25ed9"),
  ortodontiya: unsplashPhoto("photo-1720685193942-5a1c5ac7fd80"),
  oqartirish: unsplashPhoto("photo-1654373535457-383a0a4d00f9"),
  "estetik-stomatologiya": unsplashPhoto("photo-1548382131-e0ebb1f0cdea"),
  "bolalar-stomatologiyasi": unsplashPhoto("photo-1758205307836-0829c799890b"),
  konsultatsiya: unsplashPhoto("photo-1777793389944-f7165259a05c"),
};
