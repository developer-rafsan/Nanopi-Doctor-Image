import type { NextConfig } from "next";

const bodySizeLimitMb =
  Number(process.env.MAX_UPLOAD_SIZE || process.env.NEXT_PUBLIC_MAX_UPLOAD_SIZE) || 2048;

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  serverExternalPackages: ["exifr", "piexifjs"],
  logging: { incomingRequests: false, serverFunctions: false, browserToTerminal: "error" },
  experimental: {
    serverActions: {
      bodySizeLimit: `${bodySizeLimitMb}mb`,
    },
  },
  outputFileTracingIncludes: {
    "/api/*": ["./node_modules/@img/**/*"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
