import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  /* Smaller dev cold compiles: tree-shake heavy barrel-export packages */
  experimental: {
    optimizePackageImports: [
      "lucide-react",
      "framer-motion",
      "recharts",
      "@tanstack/react-query",
    ],
  },

  /**
   * libsodium-wrappers-sumo ships a broken ESM build that does
   * `import e from "./libsodium-sumo.mjs"` but that file doesn't exist
   * in its own dist folder. Force webpack to use the CJS build instead,
   * which resolves correctly via require("libsodium-sumo").
   */
  webpack(config) {
    config.resolve.alias = {
      ...config.resolve.alias,
      "libsodium-wrappers-sumo": path.resolve(
        __dirname,
        "node_modules/libsodium-wrappers-sumo/dist/modules-sumo/libsodium-wrappers.js"
      ),
    };
    return config;
  },
  typescript: {
    // Ignore TypeScript errors in near-docs folder during build
    ignoreBuildErrors: false,
  },
  // Empty turbopack config to silence warning
  turbopack: {},
  async headers() {
    const csp = [
      "default-src 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "frame-ancestors 'none'",
      "form-action 'self'",
      // Keep script policy compatible with Next/Turbopack runtime and in-app tooling.
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://va.vercel-scripts.com https://*.posthog.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob: https:",
      "connect-src 'self' https: wss:",
      // Allow only known embed providers used by the app.
      "frame-src https://www.youtube.com https://youtube.com https://docs.google.com https://www.futard.io https://futard.io",
      "upgrade-insecure-requests",
    ].join("; ");

    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // COOP same-origin breaks Coinbase Smart Wallet and other popup-based wallets (opener communication).
        ],
      },
      {
        source: "/api/:path*",
        headers: [
          // Restrict browser CORS to first-party origin only.
          { key: "Access-Control-Allow-Origin", value: "https://bynomo.fun" },
          { key: "Vary", value: "Origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
