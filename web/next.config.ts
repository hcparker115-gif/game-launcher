import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every screen is per-user and auth-gated, so we render dynamically and skip
  // Cache Components / Partial Prefetching for now.
  cacheComponents: false,
  // A preview server can build into its own folder without touching the live .next.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  serverExternalPackages: ["better-sqlite3", "@prisma/adapter-better-sqlite3"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        // Everything except /play, whose route sets its own frame and sandbox headers.
        source: "/((?!play/).*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
