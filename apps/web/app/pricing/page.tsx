import type { Metadata } from "next";
import Link from "next/link";

import { SiteShell } from "@/components/site-shell";
import { getCurrentUser } from "@/lib/auth";
import {
  CONTACT_EMAIL,
  ZTURNS_BASE_URL,
  ZTURNS_TOP_OFFERS,
  waffoPackUrl,
  zturnsOfferUrl,
} from "@/lib/commercial-offers";

export const metadata: Metadata = {
  title: "Pricing & Commercial Plans",
  description:
    "Free HSK 3.0 diagnostic practice ($0), $19 Waffo Pure-Digital HSK Study & Mock Pack, and Z-Turns 1v1 Business & HSK Coaching ($119 / $490 / $79 via Wise & Stripe).",
};

type PlanCard = {
  id: string;
  label: string;
  labelZh: string;
  price: string;
  period: string;
  railNote: string;
  description: string;
  features: string[];
  cta: string;
  ctaHref: string;
  external: boolean;
  recommended: boolean;
};

const plans: PlanCard[] = [
  {
    id: "free",
    label: "Free Diagnostic",
    labelZh: "免费诊断与基础练习",
    price: "$0",
    period: "forever",
    railNote: "No credit card required · Instant web access",
    description: "立即体验 HSK 3.0 诊断模考、服务端即时评分与 SRS 错题本预览。",
    features: [
      "浏览全部 HSK 1–9 考纲蓝图与已开放级别",
      "免费完成 HSK 诊断模考与基础专项练习",
      "即时分板块成绩报告（听力 / 阅读 / 书写）",
      "错题自动入本与间隔重复复习体验",
    ],
    cta: "Start Free Diagnostic",
    ctaHref: "/signup",
    external: false,
    recommended: false,
  },
  {
    id: "waffo-digital-pack",
    label: "Pure-Digital Pack",
    labelZh: "Waffo 纯数字备考与模考资料包",
    price: "$19",
    period: "one-time",
    railNote: "Pure-digital checkout via Waffo on Z-Turns (instant download, no subscription)",
    description: "一次性买断全套纯数字 HSK 备考资料与扩展模考包，适合自驱型成人学习者。",
    features: [
      "全级别 HSK 3.0 扩展模考包与高频题型清单",
      "配套听力 MP3 音频包与词汇/句型速查表",
      "错题复盘模板与考前 14 天冲刺清单",
      "纯数字一次性交付，无自动续费扣款",
      "持续同步本包版本纠错与词汇更新",
    ],
    cta: "Get $19 Digital Pack →",
    ctaHref: waffoPackUrl("pricing"),
    external: true,
    recommended: true,
  },
  {
    id: "zturns-coaching",
    label: "1v1 Coaching & Advisory",
    labelZh: "Z-Turns 1v1 商务汉语与备考诊断",
    price: "$119",
    period: "/ 1v1 session",
    railNote: "Settled via Wise / Stripe on Z-Turns (human coaching — NOT Waffo)",
    description: "真人 1v1 深度诊断、商务场景演练、企业高管简报与语言学校试听转化审计。",
    features: [
      "$119 Business Chinese Scenario Lesson（1v1 情景实战与纠偏）",
      "$490 Corporate Briefing（企业团队跨文化与中文沟通简报）",
      "$79 Language School Adult Trial-Loss Audit（成人试听流失诊断）",
      "基于你的 HSK 模考报告定制口语/写作突破方案",
      "独立 Wise / Stripe 结算通道，开具正式商业发票",
    ],
    cta: "Book $119 1v1 Session →",
    ctaHref: zturnsOfferUrl("business-chinese-lesson", "pricing"),
    external: true,
    recommended: false,
  },
];

export default async function PricingPage() {
  const user = await getCurrentUser();

  return (
    <SiteShell user={user}>
      <div className="page-wrapper py-16 lg:py-24 space-y-20">
        {/* Header */}
        <div className="mx-auto max-w-2xl space-y-6 text-center">
          <div className="eyebrow">Transparent USD Pricing</div>
          <h1 className="text-4xl font-semibold tracking-tight text-stone-950 md:text-5xl">
            免费诊断起步，按目标升级数字资料包或 1v1 真人诊断
          </h1>
          <p className="text-lg leading-8 text-[var(--text-secondary)]">
            从 $0 诊断模考开始；需要系统自学包选 $19 Waffo 纯数字包；需要真人 1v1 商务/备考纠偏或机构审计，直接通过 Z-Turns（Wise / Stripe）预约。
          </p>
        </div>

        {/* Pricing cards */}
        <div className="grid gap-5 md:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`relative flex min-w-0 flex-col rounded-[var(--radius-xl)] border p-6 transition-shadow sm:p-8 ${
                plan.recommended
                  ? "border-[var(--brand)] bg-[linear-gradient(145deg,#3e1309,#8e2d13_42%,#c44820_100%)] text-[var(--brand-soft)] shadow-[var(--shadow-brand)]"
                  : "border-[var(--surface-border)] bg-[var(--surface)] hover:shadow-[var(--shadow-md)]"
              }`}
            >
              {plan.recommended && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                  <span className="badge badge-brand whitespace-nowrap border-white bg-white px-3.5 py-1 text-[0.62rem] font-semibold text-[#7a2410] shadow-[var(--shadow-sm)]">
                    Most Popular · Pure Digital
                  </span>
                </div>
              )}

              {/* Plan header */}
              <div className="space-y-1.5">
                <div className={`eyebrow ${plan.recommended ? "text-white/65" : ""}`}>
                  {plan.label}
                </div>
                <div className={`text-sm ${plan.recommended ? "text-white/80" : "text-[var(--text-tertiary)]"}`}>
                  {plan.labelZh}
                </div>
              </div>

              {/* Price */}
              <div className="mt-6 flex items-baseline gap-2">
                <span
                  className={`font-display text-5xl font-semibold tracking-tight ${
                    plan.recommended ? "text-[var(--brand-soft)]" : "text-stone-950"
                  }`}
                >
                  {plan.price}
                </span>
                <span className={`text-sm ${plan.recommended ? "text-white/70" : "text-[var(--text-tertiary)]"}`}>
                  {plan.period}
                </span>
              </div>

              <div
                className={`mt-2 text-xs leading-5 ${
                  plan.recommended ? "text-amber-100/90" : "text-[var(--brand)]"
                }`}
              >
                {plan.railNote}
              </div>

              <p className={`mt-3 text-sm leading-6 ${plan.recommended ? "text-white/80" : "text-[var(--text-secondary)]"}`}>
                {plan.description}
              </p>

              {/* Divider */}
              <div className={`my-6 border-t ${plan.recommended ? "border-white/15" : "border-[var(--surface-border)]"}`} />

              {/* Features */}
              <ul className={`feature-list flex-1 ${plan.recommended ? "feature-list-inv" : ""}`}>
                {plan.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>

              {/* CTA */}
              <div className="mt-8">
                {plan.external ? (
                  <a
                    href={plan.ctaHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`btn w-full justify-center whitespace-normal py-3.5 text-center text-sm ${
                      plan.recommended
                        ? "bg-[var(--brand-soft)] text-[var(--brand)] hover:bg-white"
                        : "btn-ghost"
                    }`}
                  >
                    {plan.cta}
                  </a>
                ) : (
                  <Link
                    href={plan.ctaHref}
                    className="btn btn-ghost w-full justify-center whitespace-normal py-3.5 text-center text-sm"
                  >
                    {plan.cta}
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Z-Turns Top 1–3 Human Coaching & Institutional Offers (Wise / Stripe — NOT Waffo) */}
        <section className="space-y-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div className="space-y-2">
              <div className="eyebrow">Z-Turns Direct Services · Wise / Stripe Only (Not Waffo)</div>
              <h2 className="text-3xl font-semibold tracking-tight text-stone-950">
                1v1 商务汉语、企业简报与语言学校专项服务
              </h2>
              <p className="max-w-2xl text-sm leading-6 text-[var(--text-secondary)]">
                以下三项为人工交付的 1v1 辅导与商业顾问服务，严格与 Waffo 纯数字包分离，统一通过 Z-Turns 官方 Wise / Stripe 通道结算。
              </p>
            </div>
            <a
              href={`${ZTURNS_BASE_URL}?utm_source=hsk-prep&utm_medium=pricing`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost text-xs shrink-0"
            >
              Visit zturnsgo.com →
            </a>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {ZTURNS_TOP_OFFERS.map((offer) => (
              <div key={offer.id} className="card flex min-w-0 flex-col justify-between gap-6">
                <div className="min-w-0 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="badge badge-brand text-[0.62rem]">{offer.badge}</span>
                    <span className="text-xs text-[var(--text-tertiary)]">Wise / Stripe</span>
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-stone-950">{offer.title}</h3>
                    <div className="mt-2 flex items-baseline gap-1.5">
                      <span className="font-display text-3xl font-semibold text-[var(--brand)]">
                        {offer.price}
                      </span>
                      <span className="text-xs text-[var(--text-tertiary)]">{offer.billing}</span>
                    </div>
                  </div>
                  <p className="text-sm leading-6 text-[var(--text-secondary)]">{offer.summary}</p>
                  <ul className="feature-list">
                    {offer.deliverables.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>

                <a
                  href={zturnsOfferUrl(offer.id, "pricing")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary w-full justify-center whitespace-normal text-center text-xs"
                >
                  {offer.ctaLabel}
                </a>
              </div>
            ))}
          </div>
        </section>

        {/* KDP Companion Guides & Direct Contact */}
        <section className="card flex flex-col gap-6 bg-[var(--bg-raised)] lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="eyebrow">Print &amp; eBook · Amazon KDP</div>
            <h2 className="text-2xl font-semibold text-stone-950">
              KDP HSK Companion Guides &amp; 机构合作咨询
            </h2>
            <p className="max-w-2xl text-sm leading-7 text-[var(--text-secondary)]">
              配套纸质/电子版 HSK 词汇与思维桥梁手册（Amazon KDP 系列）及院校/企业批量采购咨询，请直接邮件联系{" "}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="font-medium text-[var(--brand)] underline underline-offset-4"
              >
                {CONTACT_EMAIL}
              </a>
              。
            </p>
          </div>
          <div className="flex min-w-0 flex-wrap gap-3 shrink-0">
            <a
              href={`${ZTURNS_BASE_URL}?utm_source=hsk-prep&utm_medium=pricing_kdp`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost whitespace-normal text-center text-xs"
            >
              Browse KDP Guides on Z-Turns →
            </a>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="btn btn-primary whitespace-normal text-center text-xs break-all"
            >
              Email {CONTACT_EMAIL}
            </a>
          </div>
        </section>

        {/* FAQ / notes */}
        <div className="card bg-[var(--bg-raised)] space-y-6">
          <div className="eyebrow">常见问题</div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                q: "$19 纯数字包和 1v1 辅导的结账通道有何区别？",
                a: "$19 HSK Study & Mock Pack 属于纯数字一次性资料包，通过 Waffo 结账并即时交付；$119 / $490 / $79 真人辅导与咨询统一通过 Z-Turns 的 Wise / Stripe 结算（不走 Waffo）。",
              },
              {
                q: "免费诊断版可以直接用吗？",
                a: "可以。注册即可免费体验诊断模考、分板块成绩报告与 SRS 错题复习，无需绑定信用卡。",
              },
              {
                q: "如何咨询 KDP 配套手册或团队定制？",
                a: `随时发送邮件至 ${CONTACT_EMAIL}，或访问 zturnsgo.com 选择对应的商务汉语 / 企业简报 / 语言学校诊断服务。`,
              },
            ].map((item) => (
              <div key={item.q} className="space-y-2">
                <div className="text-sm font-semibold text-stone-950">{item.q}</div>
                <p className="text-sm leading-6 text-[var(--text-secondary)]">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </SiteShell>
  );
}
