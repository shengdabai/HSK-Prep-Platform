import Link from "next/link";
import { notFound } from "next/navigation";

import { getRepository } from "@hsk/db";

import { getCurrentUser } from "@/lib/auth";
import { waffoPackUrl, zturnsOfferUrl } from "@/lib/commercial-offers";
import { getLevelsWithAvailability, isValidLevelCode } from "@/lib/levels";
import { SiteShell, SectionTitle } from "@/components/site-shell";
import { StartSessionButton } from "@/components/start-session-button";

const SECTION_LABELS: Record<string, string> = {
  listening: "听力 Listening",
  reading: "阅读 Reading",
  writing: "书写 Writing",
  speaking: "口语 Speaking",
  translation: "翻译 Translation",
};

export default async function LevelDetailPage({
  params,
}: {
  params: Promise<{ level: string }>;
}) {
  const { level: rawLevel } = await params;
  if (!isValidLevelCode(rawLevel)) {
    notFound();
  }

  const user = await getCurrentUser();
  const repo = getRepository();
  const { levels, exams, sets } = await getLevelsWithAvailability(repo);

  const levelInfo = levels.find((entry) => entry.code === rawLevel);
  if (!levelInfo) {
    notFound();
  }

  const levelExams = exams.filter((exam) => exam.levelCode === levelInfo.code);
  const levelSets = sets.filter((set) => set.levelCode === levelInfo.code);
  const liveOtherLevels = levels.filter((entry) => entry.isLive && entry.code !== levelInfo.code);

  return (
    <SiteShell user={user}>
      <div className="page-wrapper py-16 lg:py-24 space-y-16">
        <div className="space-y-6">
          <Link
            href="/levels"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-stone-950"
          >
            ← 返回全部 HSK 级别
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <span className={levelInfo.isLive ? "status-live" : "status-soon"}>
              {levelInfo.isLive ? "已开放" : "即将上线"}
            </span>
            <span className="badge">HSK 3.0 · 约 {levelInfo.blueprint.vocabTarget.toLocaleString()} 词</span>
            <span className="badge">
              标准卷 {levelInfo.blueprint.totalQuestions} 题 · {levelInfo.blueprint.durationMinutes} 分钟
            </span>
          </div>

          <SectionTitle
            as="h1"
            eyebrow={levelInfo.title}
            title={`${levelInfo.name} 备考与模考总览`}
            body={levelInfo.description}
          />
        </div>

        {levelInfo.isLive ? (
          <div className="grid gap-5 lg:grid-cols-2">
            {/* Mock exams card */}
            <div className="card-brand relative overflow-hidden">
              <div className="pointer-events-none absolute -right-12 -top-12 size-56 rounded-full border border-white/8" />
              <div className="relative space-y-5">
                <div>
                  <div className="eyebrow text-white/60">整卷模考</div>
                  <div className="mt-2 text-4xl font-semibold text-[var(--brand-soft)]">
                    {levelExams.length} 套已发布模考
                  </div>
                </div>
                <p className="text-sm leading-6 text-white/75">
                  按 {levelInfo.name} 真实考试结构排题，提交后服务端即时评分并生成分板块报告，错题自动进入 SRS 错题本。
                </p>

                {levelExams.length > 0 ? (
                  <div className="space-y-3">
                    {levelExams.map((exam) => (
                      <div
                        key={exam.id}
                        className="flex flex-col gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <div className="text-sm font-semibold text-white">{exam.title}</div>
                          <div className="mt-1 text-xs text-white/70">
                            {exam.itemIds.length} 题 · {exam.minutes} 分钟 · {exam.access === "free" ? "免费体验" : "Study Pack"}
                          </div>
                        </div>
                        <Link
                          href={`/practice/mock-exams/${exam.slug}`}
                          className="btn bg-[var(--brand-soft)] text-[var(--brand)] hover:bg-white text-xs shrink-0"
                        >
                          进入模考 →
                        </Link>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-white/65">该级别整卷模考整理中，可先做下方专项练习。</p>
                )}

                <Link
                  href="/practice/mock-exams"
                  className="inline-block text-xs font-medium text-[var(--brand-soft)] underline-offset-4 hover:underline"
                >
                  查看全部级别模考列表 →
                </Link>
              </div>
            </div>

            {/* Practice sets card */}
            <div className="card flex flex-col gap-6">
              <div>
                <div className="eyebrow">专项练习</div>
                <div className="mt-2 text-4xl font-semibold text-stone-950">
                  {levelSets.length} 个专项练习集
                </div>
                <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
                  按板块与题型拆分，集中突破听力、阅读或书写短板。
                </p>
              </div>

              {levelSets.length > 0 ? (
                <div className="flex-1 space-y-3">
                  {levelSets.map((set) => (
                    <div
                      key={set.id}
                      className="flex flex-col gap-3 rounded-xl border border-[var(--surface-border)] bg-[var(--bg-subtle)] p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <div className="text-sm font-semibold text-stone-900">{set.title}</div>
                        {set.description ? (
                          <div className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">
                            {set.description}
                          </div>
                        ) : null}
                      </div>
                      <StartSessionButton setId={set.id} mode="practice_set" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex-1 rounded-xl border border-dashed border-[var(--surface-border-strong)] p-6 text-center text-sm leading-6 text-[var(--text-secondary)]">
                  该级别已上线完整整卷模考，可从左侧直接开始测验，错题会自动沉淀至错题本。
                </div>
              )}

              <Link href="/practice/sets" className="btn btn-ghost text-sm">
                浏览全部专项练习 →
              </Link>
            </div>
          </div>
        ) : (
          <div className="card space-y-6">
            <div className="space-y-2">
              <div className="eyebrow">内容筹备中</div>
              <h2 className="text-2xl font-semibold text-stone-950">
                {levelInfo.name} 题库正在审核与配音中
              </h2>
              <p className="max-w-2xl text-sm leading-7 text-[var(--text-secondary)]">
                该级别架构与 HSK 3.0 考试蓝图已就绪，待版权与音频质检完成后自动开放。你可以先体验其他已上线级别：
              </p>
            </div>

            {liveOtherLevels.length > 0 ? (
              <div className="flex flex-wrap gap-2.5">
                {liveOtherLevels.map((other) => (
                  <Link
                    key={other.code}
                    href={`/levels/${other.code}`}
                    className="btn btn-ghost text-xs px-4 py-2"
                  >
                    {other.name}（{other.examCount + other.practiceSetCount} 套）→
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        )}

        {/* HSK 3.0 Blueprint breakdown */}
        <section className="space-y-5">
          <div className="eyebrow">HSK 3.0 考试结构蓝图</div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {levelInfo.blueprint.sections.map((section) => (
              <div key={section.sectionCode} className="card space-y-3">
                <div className="text-base font-semibold text-stone-950">
                  {SECTION_LABELS[section.sectionCode] ?? section.sectionCode}
                </div>
                <ul className="space-y-2 text-xs leading-6 text-[var(--text-secondary)]">
                  {section.blocks.map((block) => (
                    <li key={`${section.sectionCode}-${block.part}`}>
                      <span className="font-medium text-stone-800">
                        第 {block.part} 部分（{block.count} 题）：
                      </span>
                      {block.note}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Commercial funnel CTA */}
        <div className="flex flex-col gap-5 rounded-[var(--radius-xl)] border border-[var(--surface-border)] bg-[var(--bg-raised)] px-8 py-7 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="eyebrow">Study Pack &amp; 1v1 Coaching</div>
            <h2 className="text-xl font-semibold text-stone-950">
              想要全套 {levelInfo.name} 数字模考包或 1v1 诊断课？
            </h2>
            <p className="max-w-xl text-sm leading-6 text-[var(--text-secondary)]">
              $19 纯数字备考资料包（Waffo 结账）一次性买断；需要真人 1v1 商务/备考纠偏可选 Z-Turns $119 情景诊断课（Wise / Stripe 结算）。
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <a
              href={waffoPackUrl("level")}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary text-xs"
            >
              $19 Pure-Digital Pack →
            </a>
            <a
              href={zturnsOfferUrl("business-chinese-lesson", "level")}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost text-xs"
            >
              $119 1v1 Coaching →
            </a>
          </div>
        </div>
      </div>
    </SiteShell>
  );
}
