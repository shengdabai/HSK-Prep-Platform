import Link from "next/link";

import { getRepository } from "@hsk/db";

import { getCurrentUser } from "@/lib/auth";
import { getLevelsWithAvailability } from "@/lib/levels";
import { SiteShell, SectionTitle } from "@/components/site-shell";

export default async function LevelsPage() {
  const user = await getCurrentUser();
  const { levels } = await getLevelsWithAvailability(getRepository());
  const liveCount = levels.filter((l) => l.isLive).length;

  return (
    <SiteShell user={user}>
      <div className="page-wrapper py-16 lg:py-24 space-y-14">

        <SectionTitle
          as="h1"
          eyebrow="考试级别"
          title={`已动态开放 ${liveCount} 个 HSK 级别，完整支持 HSK 1–9`}
          body="级别开放状态由题库已发布的模考与专项套卷实时驱动，任何级别上线新套卷后自动解锁入口。"
        />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {levels.map((level) => {
            const isLive = level.isLive;
            return (
              <div
                key={level.id}
                className={`group relative flex flex-col rounded-[var(--radius-xl)] border p-7 transition-shadow ${
                  isLive
                    ? "border-[var(--surface-border-strong)] bg-[var(--surface)] hover:shadow-[var(--shadow-lg)]"
                    : "border-[var(--surface-border)] bg-[var(--bg-subtle)]"
                }`}
              >
                {/* Header row */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-3xl font-semibold tracking-tight text-stone-950">{level.name}</div>
                    {level.title && (
                      <div className="mt-0.5 text-sm text-[var(--text-tertiary)]">{level.title}</div>
                    )}
                  </div>
                  <span className={isLive ? "status-live flex-shrink-0" : "status-soon flex-shrink-0"}>
                    {isLive ? "开放" : "即将上线"}
                  </span>
                </div>

                {/* Description */}
                <p className={`mt-4 flex-1 text-sm leading-6 ${isLive ? "text-[var(--text-secondary)]" : "text-[var(--text-tertiary)]"}`}>
                  {level.description}
                </p>

                {/* Live metrics */}
                <div className="mt-4 flex flex-wrap gap-2 text-xs text-[var(--text-tertiary)]">
                  <span>约 {level.blueprint.vocabTarget.toLocaleString()} 词</span>
                  {isLive ? (
                    <>
                      <span>·</span>
                      <span className="font-medium text-stone-700">
                        {level.examCount} 套模考 / {level.practiceSetCount} 套专项
                      </span>
                    </>
                  ) : null}
                </div>

                {/* CTA */}
                <div className="mt-6">
                  {isLive ? (
                    <Link
                      href={`/levels/${level.code}`}
                      className="btn btn-primary text-xs px-5 py-2.5"
                    >
                      进入 {level.name} →
                    </Link>
                  ) : (
                    <Link
                      href={`/levels/${level.code}`}
                      className="text-xs font-medium text-[var(--text-secondary)] hover:text-stone-950"
                    >
                      查看 {level.name} 考纲蓝图 →
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Info banner */}
        <div className="card flex flex-col gap-4 bg-[var(--bg-raised)] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="eyebrow">关于 HSK 3.0</div>
            <p className="mt-2 max-w-lg text-sm leading-6 text-[var(--text-secondary)]">
              新版 HSK 3.0 设立 1–9 九个级别，覆盖听力、阅读、书写、口语与翻译。本平台题目、媒体资源与评分报告全面对齐新版考纲。
            </p>
          </div>
          <Link href="/pricing" className="btn btn-ghost text-xs whitespace-nowrap flex-shrink-0">
            查看价格与 1v1 诊断
          </Link>
        </div>

      </div>
    </SiteShell>
  );
}
