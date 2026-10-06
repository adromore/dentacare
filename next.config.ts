import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The floating dev badge overlaps the mobile bottom navigation.
  devIndicators: false,
  poweredByHeader: false,
  // Dev server reachable through a Cloudflare quick tunnel (Telegram Mini App needs HTTPS).
  allowedDevOrigins: ["*.trycloudflare.com"],
};

export default nextConfig;
