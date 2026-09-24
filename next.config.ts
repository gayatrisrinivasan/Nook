import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // react-pdf must run as a plain Node package, not bundled
  serverExternalPackages: ["@react-pdf/renderer"],
  // ship the PDF fonts with the export function on Vercel
  outputFileTracingIncludes: {
    "/api/export": ["./src/assets/fonts/**/*"],
  },
};

export default nextConfig;
