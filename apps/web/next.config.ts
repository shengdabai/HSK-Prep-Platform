import type { NextConfig } from "next";

// Only force upgrade-insecure-requests on real HTTPS deployments (Vercel or explicit FORCE_HTTPS_CSP=1)
// so local HTTP production verification (`next start` on http://127.0.0.1) never triggers ERR_SSL_PROTOCOL_ERROR.
const enableUpgradeInsecureRequests =
  process.env.VERCEL === "1" || process.env.FORCE_HTTPS_CSP === "1";

const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co https://api.stripe.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(enableUpgradeInsecureRequests ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=(self)" },
];

const nextConfig: NextConfig = {
  transpilePackages: ["@hsk/shared", "@hsk/db", "@hsk/ui"],
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
  images: {
    // 现代格式优先,自动协商:AVIF 体积最小,WebP 兜底,原 PNG 最后。
    formats: ["image/avif", "image/webp"],
    // 题图/选项图实际渲染宽度有限(题图 max-w-sm≈384px,选项图 1/3 列≈300px),
    // 收窄候选尺寸避免生成无谓的大图变体。
    deviceSizes: [384, 640, 750, 828, 1080],
    imageSizes: [96, 128, 200, 256, 384],
    // 将来切到 Supabase Storage / 图床时在此放行远端域名。
    remotePatterns: [],
  },
};

export default nextConfig;
