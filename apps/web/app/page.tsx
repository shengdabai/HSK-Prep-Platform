import Link from "next/link";

import { getRepository } from "@hsk/db";
import { nonOfficialStatement } from "@hsk/shared";

import { getCurrentUser } from "@/lib/auth";
import { waffoPackUrl, zturnsOfferUrl } from "@/lib/commercial-offers";
import { getLevelsWithAvailability } from "@/lib/levels";
import { SiteShell, SectionTitle } from "@/components/site-shell";

export default async function HomePage() {
  const user = await getCurrentUser();
  const repo = getRepository();
  const { levels, exams, sets } = await getLevelsWithAvailability(repo);
  const liveLevels = levels.filter((level) => level.isLive);
  const primaryLevel = liveLevels[0]?.code ?? "hsk-1";

  return (
    <SiteShell user={user}>
      {/* ── Hero ──────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div className="page-wrapper grid min-h-[calc(100svh-60px)] items-center gap-12 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
          {/* Left: copy */}
          <div className="space-y-8 lg:pb-8">
            <div className="badge badge-brand">
              <span className="inline-block size-1.5 rounded-full bg-[var(--brand)]" />
              对齐 HSK 3.0 新版考试标准 · {liveLevels.length} 个级别已上线
            </div>

            <div className="space-y-5">
              <h1
                className="font-display text-stone-950"
                style={{ fontSize: "var(--text-display)", lineHeight: 1.15, letterSpacing: "-0.03em" }}
              >
                AI 驱动的
                <br />
                <span style={{ color: "var(--brand)" }}>HSK 自动模考</span>
                <br />
                与备考闭环
              </h1>
              <p className="max-w-lg text-lg leading-8 text-[var(--text-secondary)]">
                覆盖听力、阅读、书写全科题型，配套音频与题图自动生成，提交即出分板块成绩报告与 SRS 间隔重复错题本——从免费诊断直达系统提分。
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link href={`/levels/${primaryLevel}`} className="btn btn-primary px-7 py-3.5 text-sm">
                免费开始诊断模考
              </Link>
              <Link href="/pricing" className="btn btn-ghost px-7 py-3.5 text-sm">
                $19 数字包 &amp; 1v1 辅导
              </Link>
            </div>

            {/* Trust signals */}
            <div className="flex flex-wrap items-center gap-6 border-t border-[var(--surface-border)] pt-6">
              {[
                ["HSK 3.0", "新版题型结构对齐"],
                [`${liveLevels.length} 个级别`, "动态开放即测即评"],
                ["$0 / $19 / $119", "透明 USD 升级路径"],
              ].map(([val, lbl]) => (
                <div key={val} className="leading-snug">
                  <div className="text-base font-semibold text-stone-900">{val}</div>
                  <div className="text-xs text-[var(--text-tertiary)]">{lbl}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: feature card */}
          <div className="card-brand relative overflow-hidden">
            {/* Decorative rings */}
            <div className="pointer-events-none absolute -right-16 -top-16 size-72 rounded-full border border-white/8 opacity-60" />
            <div className="pointer-events-none absolute -right-8 -top-8 size-48 rounded-full border border-white/10 opacity-50" />

            <div className="relative grid h-full content-between gap-8">
              <div>
                <div className="eyebrow text-white/60">当前题库实时覆盖</div>
                <div className="mt-3 text-3xl font-semibold leading-snug text-[var(--brand-soft)]">
                  HSK 1–9 完整架构<br />现已上线 {liveLevels.length} 个级别
                </div>
              </div>

              <div className="grid gap-4">
                {[
                  {
                    num: `${exams.length} 套`,
                    label: "已发布模考",
                    desc: "整卷计时 · 服务端判分 · 分板块诊断报告",
                  },
                  {
                    num: `${sets.length} 个`,
                    label: "专项练习集",
                    desc: "按板块拆解 · 错题自动进入 SRS 复习队列",
                  },
                  {
                    num: "纯数字 + 1v1",
                    label: "Z-Turns 升级闭环",
                    desc: "$19 Waffo 纯数字包 · $119 Wise/Stripe 1v1 诊断课",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-white/12 bg-white/8 px-5 py-4 backdrop-blur-sm"
                  >
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-semibold text-[var(--brand-soft)]">{item.num}</span>
                      <span className="text-sm font-medium text-white/75">{item.label}</span>
                    </div>
                    <div className="mt-1 text-xs leading-5 text-white/60">{item.desc}</div>
                  </div>
                ))}
              </div>

              <Link
                href="/levels"
                className="btn w-full justify-center bg-[var(--brand-soft)] text-[var(--brand)] hover:bg-white"
              >
                浏览全部已开放 HSK 级别 →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── What makes it different ───────────────────────────────────── */}
      <section className="section border-t border-[var(--surface-border)] bg-[var(--bg-subtle)]">
        <div className="page-wrapper space-y-14">
          <SectionTitle
            eyebrow="核心优势"
            title="从测验诊断到错题掌握的一体化备考体验"
            body="不是静态 PDF 搬上网——从题型建模、音频配图、CJK 输入法兼容到 SRS 复习，每一环都面向真实考试与成人学习者打磨。"
          />

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: "🎯",
                title: "对齐 HSK 3.0 考纲",
                body: "按照新版标准建模听力、阅读、书写、口语与翻译结构，支持 HSK 1–9 全部级别蓝图。",
              },
              {
                icon: "🎧",
                title: "配套音频与题图联动",
                body: "听力音频与视觉题图随题绑定，避免外部资源断链，沉浸还原真实机考体验。",
              },
              {
                icon: "📊",
                title: "服务端评分与多维报告",
                body: "提交后服务端基于冻结快照即时评分，按技能与题型拆解短板并给出下一步提分路径。",
              },
              {
                icon: "🧠",
                title: "SRS 间隔重复错题本",
                body: "错题直接展示完整题干、选项与可展开解析，配合 SM-2 四档记忆反馈科学安排复习。",
              },
              {
                icon: "✍️",
                title: "中文输入法与长文写作友好",
                body: "书写题原生保护拼音选词组合态并支持最高 2,000 字长文与缩写题作答，不丢草稿。",
              },
              {
                icon: "🔒",
                title: "版权清晰，内容安全合规",
                body: "只上线已审核、版权清晰的原创与改写内容，生产链路全程执行 fail-closed 内容安全审核。",
              },
            ].map((f) => (
              <div key={f.title} className="card">
                <div className="mb-4 text-2xl">{f.icon}</div>
                <h3 className="text-lg font-semibold tracking-tight text-stone-950">{f.title}</h3>
                <p className="mt-2.5 text-sm leading-6 text-[var(--text-secondary)]">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Dynamic Levels ────────────────────────────────────────────── */}
      <section className="section">
        <div className="page-wrapper grid gap-14 lg:grid-cols-[0.85fr_1.15fr]">
          <SectionTitle
            eyebrow="考试级别"
            title={`动态开放 ${liveLevels.length} 个 HSK 级别`}
            body="只要题库中有已发布模考或专项练习，对应级别即自动开放独立入口，无需硬编码等待发版。"
          />

          <div className="grid gap-3 sm:grid-cols-2">
            {levels.map((level) => {
              const isLive = level.isLive;
              return (
                <Link
                  key={level.id}
                  href={`/levels/${level.code}`}
                  className={`group rounded-2xl border p-5 transition-shadow ${
                    isLive
                      ? "border-[var(--surface-border-strong)] bg-[var(--surface)] hover:shadow-[var(--shadow-md)]"
                      : "border-[var(--surface-border)] bg-[var(--bg-subtle)] opacity-75"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xl font-semibold text-stone-950">{level.name}</div>
                    <span className={isLive ? "status-live" : "status-soon"}>
                      {isLive ? "开放" : "即将上线"}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">{level.description}</p>
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="text-[var(--text-tertiary)]">
                      {isLive
                        ? `${level.examCount} 套模考 · ${level.practiceSetCount} 套专项`
                        : `约 ${level.blueprint.vocabTarget.toLocaleString()} 词蓝图`}
                    </span>
                    <span className="font-medium text-[var(--brand)]">
                      {isLive ? "进入 →" : "查看考纲 →"}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Stats banner ─────────────────────────────────────────────── */}
      <section className="border-y border-[var(--surface-border)] bg-[var(--bg-subtle)]">
        <div className="page-wrapper py-14">
          <div className="grid gap-10 text-center sm:grid-cols-3">
            {[
              { value: `${liveLevels.length}`, label: "已上线 HSK 级别" },
              { value: `${exams.length}+`, label: "整卷模考套卷" },
              { value: "HSK 3.0", label: "新版标准对齐" },
            ].map((s) => (
              <div key={s.label}>
                <div className="stat-value">{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Compliance ───────────────────────────────────────────────── */}
      <section className="section">
        <div className="page-wrapper">
          <div className="card grid gap-8 md:grid-cols-[1.1fr_0.9fr]">
            <div>
              <div className="eyebrow">合规声明</div>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-stone-950 md:text-3xl">
                非官方声明与内容<br />发布边界已纳入产品设计
              </h2>
            </div>
            <div className="space-y-4 text-sm leading-7 text-[var(--text-secondary)]">
              <p>{nonOfficialStatement}</p>
              <p>平台只读取已审核、已发布、版权已清理的内容，不直接对外搬运原始真题 PDF。</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Commercial CTA ───────────────────────────────────────────── */}
      <section className="section">
        <div className="page-wrapper">
          <div
            className="relative overflow-hidden rounded-[var(--radius-xl)] px-8 py-14 text-center text-[var(--brand-soft)] md:px-16 md:py-20"
            style={{ background: "linear-gradient(135deg, #3e1309 0%, #8e2d13 50%, #c44820 100%)", boxShadow: "var(--shadow-xl)" }}
          >
            <div className="pointer-events-none absolute -left-20 -top-20 size-80 rounded-full border border-white/8" />
            <div className="pointer-events-none absolute -bottom-16 -right-16 size-64 rounded-full border border-white/8" />
            <div className="relative space-y-6">
              <div className="eyebrow text-white/60">Start Free · Upgrade When Ready</div>
              <h2 className="text-3xl font-semibold tracking-tight text-white md:text-4xl">
                先做免费 HSK 诊断，再按需获取 $19 数字包或 $119 1v1 辅导
              </h2>
              <p className="mx-auto max-w-xl text-base leading-7 text-white/75">
                免费注册即可测出真实薄弱板块；想系统冲刺可选 Waffo $19 纯数字备考包，或通过 Z-Turns（Wise / Stripe）预约 1v1 商务汉语诊断课。
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link href="/signup" className="btn bg-white px-7 py-3.5 text-[var(--brand)] hover:bg-[var(--brand-soft)]">
                  免费注册诊断
                </Link>
                <a
                  href={waffoPackUrl("home")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn border border-white/35 px-7 py-3.5 text-white hover:bg-white/10"
                >
                  $19 Pure-Digital Pack →
                </a>
                <a
                  href={zturnsOfferUrl("business-chinese-lesson", "home")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn border border-white/25 px-7 py-3.5 text-white/90 hover:bg-white/10"
                >
                  $119 1v1 Coaching →
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
