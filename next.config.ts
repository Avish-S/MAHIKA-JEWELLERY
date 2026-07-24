import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Hide the floating Next.js dev-tools indicator (the "N" button). It only ever
  // appears in `next dev`; this removes it there too so the admin console is
  // uncluttered while working locally.
  devIndicators: false,

  images: {
    // Seed photography (Unsplash) plus Supabase Storage, which is where the
    // owner's own uploads land via the admin Media Library. The `**.supabase.co`
    // pattern covers this project's storage host without hardcoding the ref.
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "**.supabase.co" },
    ],
    // Spec Doc 4 / Addendum: Lighthouse 90+. Modern formats, long cache.
    formats: ["image/avif", "image/webp"],
  },

  experimental: {
    optimizePackageImports: ["lucide-react"],
  },

  // Baseline security headers on every response. Vercel does not add these by
  // default, and running an admin CMS on the same origin as the storefront
  // makes clickjacking and MIME-sniffing protection worth having.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
