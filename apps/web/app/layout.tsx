import type { Metadata } from "next";
import "./globals.css";

const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "https://hsk.zturnsgo.com").replace(/\/+$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "HSK Prep Platform — HSK 3.0 中文自动模考与专项备考平台",
    template: "%s | HSK Prep Platform",
  },
  description:
    "对齐新版 HSK 3.0 考试标准的中文备考平台：覆盖 HSK 1–9 整卷模考、听力/阅读/书写专项练习、即时分板块诊断报告、SRS 错题本，以及 Z-Turns 纯数字备考包与 1v1 商务汉语诊断辅导。",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "zh_CN",
    url: SITE_URL,
    siteName: "HSK Prep Platform",
    title: "HSK Prep Platform — HSK 3.0 中文自动模考与专项备考平台",
    description:
      "免费 HSK 3.0 诊断模考、分板块成绩报告、SRS 错题本，以及 $19 纯数字备考资料包与 $119 1v1 商务汉语诊断课。",
  },
  twitter: {
    card: "summary_large_image",
    title: "HSK Prep Platform — HSK 3.0 中文自动模考与专项备考平台",
    description:
      "HSK 1–9 整卷模考、分板块成绩报告与 SRS 错题本，支持 $19 纯数字备考包及 Z-Turns 1v1 诊断辅导。",
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "EducationalOrganization",
      name: "HSK Prep Platform · Z-Turns",
      url: SITE_URL,
      email: "tony@zturnsgo.com",
      sameAs: ["https://zturnsgo.com"],
      description:
        "Independent Chinese language exam preparation and business Chinese coaching platform aligned with HSK 3.0 standards.",
    },
    {
      "@type": "WebApplication",
      name: "HSK Prep Platform",
      url: SITE_URL,
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web",
      inLanguage: ["zh-CN", "en"],
      offers: [
        {
          "@type": "Offer",
          name: "Free Diagnostic & HSK Practice",
          price: "0",
          priceCurrency: "USD",
          url: `${SITE_URL}/signup`,
        },
        {
          "@type": "Offer",
          name: "Waffo Pure-Digital HSK Study & Mock Pack",
          price: "19",
          priceCurrency: "USD",
          url: "https://zturnsgo.com/pricing?pack=hsk-prep-pack&utm_source=hsk-prep&utm_medium=schema",
        },
        {
          "@type": "Offer",
          name: "Business Chinese Scenario Lesson (1v1)",
          price: "119",
          priceCurrency: "USD",
          url: "https://zturnsgo.com/pricing?offer=business-chinese-lesson&utm_source=hsk-prep&utm_medium=schema",
        },
      ],
    },
  ],
};

const jsonLdHtml = JSON.stringify(structuredData).replace(/</g, "\\u003c");

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdHtml }}
        />
        {children}
      </body>
    </html>
  );
}
