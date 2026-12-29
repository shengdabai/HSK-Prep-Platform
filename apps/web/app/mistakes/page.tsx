import { getRepository } from "@hsk/db";

import { requireUser } from "@/lib/auth";
import { hydrateMistakes } from "@/lib/mistakes-hydration";
import { SiteShell, SectionTitle } from "@/components/site-shell";
import { MistakeReviewCard, MistakeSummaryCard } from "@/components/mistake-review";

export default async function MistakesPage() {
  const user = await requireUser();
  const repo = getRepository();

  // Fetch both due-queue and full list in parallel.
  const [dueMistakes, allMistakes] = await Promise.all([
    repo.getDueMistakes(user.id),
    repo.getMistakes(user.id),
  ]);

  // Hydrate full question details once across all mistakes (deduped by itemId).
  const hydratedAll = await hydrateMistakes(allMistakes, (itemId) => repo.getItem(itemId));
  const questionByItemId = new Map(hydratedAll.map((entry) => [entry.mistake.itemId, entry.question]));

  const dueIds = new Set(dueMistakes.map((m) => m.id));
  const hydratedDue = dueMistakes.map((mistake) => ({
    mistake,
    question: questionByItemId.get(mistake.itemId) ?? null,
  }));
  const hydratedNotDue = hydratedAll.filter((entry) => !dueIds.has(entry.mistake.id));

  return (
    <SiteShell user={user}>
      <div className="mx-auto max-w-7xl space-y-14 px-6 py-16 lg:px-10">
        <SectionTitle
          as="h1"
          eyebrow="Mistake book"
          title="错题本"
          body="服务端在提交评分时自动写入错题记录。先回忆再展开答案解析，并用 SRS 间隔重复安排复习。"
        />

        {/* Due queue */}
        <section className="space-y-5">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-semibold text-stone-950">
              待复习队列
            </h2>
            {hydratedDue.length > 0 && (
              <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-700">
                {hydratedDue.length} 条到期
              </span>
            )}
          </div>

          {hydratedDue.length > 0 ? (
            <div className="grid gap-4">
              {hydratedDue.map(({ mistake, question }) => (
                <MistakeReviewCard key={mistake.id} item={mistake} question={question} />
              ))}
            </div>
          ) : (
            <div className="rounded-[1.8rem] border border-stone-900/10 bg-white/75 p-6 text-stone-600">
              目前没有到期的复习任务。保持这个节奏！
            </div>
          )}
        </section>

        {/* Non-due mistakes */}
        {hydratedNotDue.length > 0 && (
          <section className="space-y-5">
            <h2 className="text-xl font-semibold text-stone-950">其他错题</h2>
            <div className="grid gap-4">
              {hydratedNotDue.map(({ mistake, question }) => (
                <MistakeSummaryCard key={mistake.id} item={mistake} question={question} />
              ))}
            </div>
          </section>
        )}

        {allMistakes.length === 0 && (
          <div className="rounded-[1.8rem] border border-stone-900/10 bg-white/75 p-6 text-stone-600">
            还没有错题记录。完成一套模考或专项练习后会自动生成。
          </div>
        )}
      </div>
    </SiteShell>
  );
}
