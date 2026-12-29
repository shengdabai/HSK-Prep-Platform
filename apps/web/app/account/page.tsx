import Link from "next/link";

import { getRepository } from "@hsk/db";

import { requireUser } from "@/lib/auth";
import { waffoPackUrl, zturnsOfferUrl } from "@/lib/commercial-offers";
import { getLevelsWithAvailability } from "@/lib/levels";
import { LogoutButton } from "@/components/logout-button";
import { SiteShell } from "@/components/site-shell";

export default async function AccountPage() {
  const user = await requireUser();
  const repo = getRepository();
  const { levels, exams, sets } = await getLevelsWithAvailability(repo);
  const liveLevelsCount = levels.filter((level) => level.isLive).length;

  const isPro = user.plan !== "free";

  return (
    <SiteShell user={user}>
      <div className="page-wrapper py-16 lg:py-24">
        <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
          {/* ── Main column ────────────────────────────────────────── */}
          <div className="space-y-10">
            {/* User header */}
            <div className="space-y-2">
              <div className="eyebrow">账户</div>
              <h1 className="text-4xl font-semibold tracking-tight text-stone-950 md:text-5xl">
                {user.fullName}
              </h1>
              <p className="text-base text-[var(--text-secondary)]">
                {user.email}
                <span className="mx-2 text-[var(--surface-border-strong)]">·</span>
                <span className="capitalize">{user.role}</span>
                <span className="mx-2 text-[var(--surface-border-strong)]">·</span>
                <span className={isPro ? "font-medium text-[var(--brand)]" : ""}>
                  {user.plan === "free" ? "免费诊断版" : user.plan === "pro" ? "Pro" : user.plan}
                </span>
              </p>
            </div>

            {/* Stats row */}
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { label: "已开放级别", value: `${liveLevelsCount}`, unit: "级" },
                { label: "可做模考", value: `${exams.length}`, unit: "套" },
                { label: "专项练习", value: `${sets.length}`, unit: "个" },
              ].map(({ label, value, unit }) => (
                <div key={label} className="card">
                  <div className="eyebrow">{label}</div>
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="stat-value text-3xl">{value}</span>
                    {unit && <span className="text-sm text-[var(--text-tertiary)]">{unit}</span>}
                  </div>
                </div>
              ))}
            </div>

            {/* Quick links */}
            <div className="space-y-4">
              <div className="eyebrow">快速入口</div>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { href: "/practice/mock-exams", label: "模考列表", desc: "开始或继续一套整卷模考" },
                  { href: "/practice/sets", label: "专项练习", desc: "针对薄弱板块集中训练" },
                  { href: "/mistakes", label: "SRS 错题本", desc: "展开原题解析并按间隔复习" },
                  { href: "/levels", label: "HSK 级别总览", desc: `查看全部 ${liveLevelsCount} 个已开放级别` },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group flex items-center justify-between rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] px-5 py-4 transition-shadow hover:border-[var(--surface-border-strong)] hover:shadow-[var(--shadow-sm)]"
                  >
                    <div>
                      <div className="text-sm font-medium text-stone-900 group-hover:text-[var(--brand)]">
                        {item.label}
                      </div>
                      <div className="mt-0.5 text-xs text-[var(--text-tertiary)]">{item.desc}</div>
                    </div>
                    <span className="text-[var(--text-tertiary)] transition-transform group-hover:translate-x-0.5">→</span>
                  </Link>
                ))}
              </div>
            </div>

            {/* Upgrade nudge for free users */}
            {!isPro && (
              <div className="flex flex-col gap-5 rounded-[var(--radius-xl)] border border-[var(--brand)]/20 bg-[rgba(159,50,21,0.04)] px-7 py-6">
                <div>
                  <div className="eyebrow text-[var(--brand)]">Upgrade Options · Transparent USD</div>
                  <div className="mt-1 text-base font-semibold text-stone-900">
                    按需解锁 $19 纯数字备考资料包或 $119 1v1 诊断辅导
                  </div>
                  <p className="mt-1.5 text-sm leading-6 text-[var(--text-secondary)]">
                    $19 Waffo 纯数字包一次性买断全套 HSK 备考资料；需要真人导师按报告纠偏，可选 Z-Turns $119 商务/HSK 1v1 课（Wise / Stripe 结算）。
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <a
                    href={waffoPackUrl("account")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary text-xs"
                  >
                    $19 Pure-Digital Pack →
                  </a>
                  <a
                    href={zturnsOfferUrl("business-chinese-lesson", "account")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-ghost text-xs"
                  >
                    $119 1v1 Coaching →
                  </a>
                  <Link href="/pricing" className="btn btn-ghost-soft text-xs">
                    查看全部价格方案
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* ── Sidebar ────────────────────────────────────────────── */}
          <aside className="space-y-5">
            {/* Plan card */}
            <div
              className={`space-y-4 rounded-[var(--radius-xl)] p-6 ${
                isPro
                  ? "bg-[linear-gradient(145deg,#3e1309,#8e2d13_42%,#c44820_100%)] text-[var(--brand-soft)]"
                  : "border border-[var(--surface-border)] bg-[var(--bg-raised)]"
              }`}
            >
              <div className={`eyebrow ${isPro ? "text-white/60" : ""}`}>当前方案</div>
              <div className={`text-2xl font-semibold ${isPro ? "text-[var(--brand-soft)]" : "text-stone-950"}`}>
                {isPro ? "已激活扩展权限" : "免费诊断版 ($0)"}
              </div>
              <p className={`text-sm leading-6 ${isPro ? "text-white/75" : "text-[var(--text-secondary)]"}`}>
                {isPro
                  ? "你已解锁扩展模考与专项练习权限，新增题库自动同步。"
                  : "免费体验诊断模考与错题本；可随时购买 $19 纯数字包或预约 $119 1v1 辅导。"}
              </p>
              {!isPro && (
                <Link href="/pricing" className="btn btn-primary w-full justify-center py-3 text-xs">
                  查看 USD 升级方案
                </Link>
              )}
            </div>

            {/* Settings card */}
            <div className="card space-y-5 bg-[var(--bg-raised)]">
              <div className="eyebrow">账户设置</div>
              <p className="text-sm leading-6 text-[var(--text-secondary)]">
                如需发票、团队采购或账户数据导出协助，请联系{" "}
                <a
                  href="mailto:tony@zturnsgo.com"
                  className="font-medium text-[var(--brand)] underline underline-offset-4"
                >
                  tony@zturnsgo.com
                </a>
                。
              </p>
              <div className="border-t border-[var(--surface-border)] pt-4">
                <LogoutButton />
              </div>
            </div>
          </aside>
        </div>
      </div>
    </SiteShell>
  );
}
