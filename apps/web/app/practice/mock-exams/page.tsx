import Link from "next/link";

import { getRepository } from "@hsk/db";

import { getCurrentUser } from "@/lib/auth";
import { SiteShell, SectionTitle } from "@/components/site-shell";

export default async function MockExamsPage() {
  const user = await getCurrentUser();
  const exams = await getRepository().getMockExams();

  return (
    <SiteShell user={user}>
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-16 lg:px-10">
        <SectionTitle
          as="h1"
          eyebrow="Mock exams"
          title="HSK 整卷模考列表"
          body="覆盖全部已开放级别的模拟试卷。免费体验卷立即可测，提交后自动生成分板块诊断报告并沉淀错题。"
        />
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {exams.map((exam) => (
            <Link
              key={exam.id}
              href={`/practice/mock-exams/${exam.slug}`}
              className="rounded-[2rem] border border-stone-900/10 bg-white/75 p-6 transition-shadow hover:shadow-[var(--shadow-md)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="text-2xl font-semibold text-stone-950">{exam.title}</div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="rounded-full bg-[var(--brand-soft)] px-3 py-0.5 text-xs font-medium uppercase tracking-[0.14em] text-[var(--brand)]">
                    {exam.levelCode.toUpperCase()}
                  </span>
                  <span className="rounded-full bg-stone-100 px-3 py-0.5 text-xs uppercase tracking-[0.14em] text-stone-600">
                    {exam.access}
                  </span>
                </div>
              </div>
              <p className="mt-4 text-base leading-7 text-stone-600">{exam.description}</p>
              <div className="mt-4 text-sm text-stone-500">
                {exam.itemIds.length} 题 · {exam.minutes} 分钟
              </div>
            </Link>
          ))}
        </div>
      </div>
    </SiteShell>
  );
}
