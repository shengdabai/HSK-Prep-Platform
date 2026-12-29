import type { MetadataRoute } from "next";

const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "https://hsk.zturnsgo.com").replace(/\/+$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/levels", "/levels/", "/practice/", "/pricing", "/llms.txt"],
        disallow: ["/admin", "/api/", "/account", "/mistakes", "/session/", "/report/", "/forbidden"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
