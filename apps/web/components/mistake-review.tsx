"use client";

import { useState, useTransition } from "react";
import Image from "next/image";

import type { MistakeEntry, ReviewGrade } from "@hsk/shared";
import type { MistakeQuestionSnapshot } from "@/lib/mistakes-hydration";

type ReviewState =
  | { status: "idle" }
  | { status: "reviewing" }
  | { status: "done"; updated: MistakeEntry }
  | { status: "error"; message: string };

const GRADE_CONFIG: {
  grade: ReviewGrade;
  label: string;
  description: string;
  className: string;
}[] = [
  {
    grade: "again",
    label: "再来一次",
    description: "完全不记得",
    className:
      "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100",
  },
  {
    grade: "hard",
    label: "困难",
    description: "想起来了但很费力",
    className:
      "border border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100",
  },
  {
    grade: "good",
    label: "良好",
    description: "稍有犹豫后想起",
    className:
      "border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100",
  },
  {
    grade: "easy",
    label: "简单",
    description: "立刻想起来了",
    className:
      "border border-green-200 bg-green-50 text-green-700 hover:bg-green-100",
  },
];

function formatDue(isoDate: string | undefined): string {
  if (!isoDate) return "立即";
  const d = new Date(isoDate);
  const now = new Date();
  const diffMs = d.getTime() - now.getTime();
  const diffDays = Math.round(diffMs / 86_400_000);
  if (diffDays <= 0) return "立即";
  if (diffDays === 1) return "明天";
  return `${diffDays} 天后`;
}

function QuestionBody({
  itemId,
  question,
  showAnswer,
  onToggleAnswer,
}: {
  itemId: string;
  question?: MistakeQuestionSnapshot | null;
  showAnswer: boolean;
  onToggleAnswer: () => void;
}) {
  if (!question) {
    return (
      <div className="mt-3 rounded-2xl border border-dashed border-stone-300 bg-stone-50/70 px-4 py-3 text-sm text-stone-600">
        题目内容暂时不可用（编号：{itemId}）。
      </div>
    );
  }

  const heading = question.stem || question.title;
  const correctChoice = question.options.find((opt) => opt.id === question.correctOptionId);
  const resolvedAnswer =
    question.answerText ||
    (correctChoice ? `${correctChoice.label}. ${correctChoice.text}` : question.correctOptionId);

  return (
    <div className="mt-3 space-y-3">
      {heading ? (
        <div className="text-base font-semibold leading-7 text-stone-950">{heading}</div>
      ) : null}

      {question.context ? (
        <div className="rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-xs leading-6 text-stone-700">
          <span className="font-medium text-stone-500">材料：</span>
          <span className="whitespace-pre-wrap">{question.context}</span>
        </div>
      ) : null}

      {question.imageUrl ? (
        <Image
          src={question.imageUrl}
          alt={question.prompt || heading || "错题配图"}
          width={280}
          height={210}
          loading="lazy"
          className="h-auto w-full max-w-[280px] rounded-2xl border border-stone-200 object-contain"
        />
      ) : null}

      {question.audioUrl ? (
        <audio controls preload="none" src={question.audioUrl} className="w-full max-w-md">
          当前浏览器不支持音频播放。
        </audio>
      ) : null}

      {question.prompt && question.prompt !== heading ? (
        <p className="text-base leading-7 text-stone-800">{question.prompt}</p>
      ) : null}

      {question.options.length > 0 ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {question.options.map((opt) => {
            const isCorrect = showAnswer && opt.id === question.correctOptionId;
            return (
              <li
                key={opt.id}
                className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-sm leading-6 ${
                  isCorrect
                    ? "border-green-300 bg-green-50 text-green-900"
                    : "border-stone-200/80 bg-white/80 text-stone-700"
                }`}
              >
                <span className="shrink-0 font-semibold text-stone-500">{opt.label}.</span>
                <span className="flex-1">{opt.text}</span>
                {isCorrect ? (
                  <span className="shrink-0 text-xs font-semibold text-green-700">✓ 正确</span>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}

      <div>
        <button
          type="button"
          onClick={onToggleAnswer}
          aria-expanded={showAnswer}
          className="rounded-full border border-stone-900/15 bg-stone-50 px-4 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
        >
          {showAnswer ? "隐藏答案与解析" : "显示答案与解析"}
        </button>
      </div>

      {showAnswer ? (
        <div className="space-y-2 rounded-2xl border border-green-200 bg-green-50/80 px-4 py-3 text-sm leading-6 text-green-950">
          {resolvedAnswer ? (
            <div>
              <span className="font-semibold text-green-800">参考答案：</span>
              <span>{resolvedAnswer}</span>
            </div>
          ) : null}
          {question.explanation ? (
            <p className="text-xs leading-6 text-green-900">
              <span className="font-semibold">解析：</span>
              {question.explanation}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function MistakeReviewCard({
  item,
  question,
}: {
  item: MistakeEntry;
  question?: MistakeQuestionSnapshot | null;
}) {
  const [state, setState] = useState<ReviewState>({ status: "idle" });
  const [showAnswer, setShowAnswer] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleGrade(grade: ReviewGrade) {
    startTransition(async () => {
      setState({ status: "reviewing" });
      try {
        const res = await fetch("/api/mistakes/review", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ itemId: item.itemId, grade }),
        });
        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          setState({
            status: "error",
            message:
              res.status === 403
                ? body.error ?? "权限不足，无法提交错题评分。"
                : body.error ?? `请求失败 (${res.status})`,
          });
          return;
        }
        const data = (await res.json()) as { mistake: MistakeEntry };
        setState({ status: "done", updated: data.mistake });
      } catch {
        setState({ status: "error", message: "网络错误，请重试。" });
      }
    });
  }

  const isBusy = isPending || state.status === "reviewing";

  if (state.status === "done") {
    const { updated } = state;
    const summaryTitle = question?.prompt || question?.stem || question?.title || item.itemId;
    return (
      <div className="rounded-[1.7rem] border border-stone-900/10 bg-white/80 p-5">
        <div className="text-xs uppercase tracking-[0.24em] text-stone-500">
          {item.levelCode} / {item.sectionCode} / {item.setSlug}
        </div>
        <div className="mt-2 text-sm font-medium text-stone-800">{summaryTitle}</div>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-stone-500">
          <span className="rounded-full bg-green-50 px-3 py-1 text-green-700">
            已评分 ✓
          </span>
          <span>下次复习：{formatDue(updated.dueAt)}</span>
          <span>间隔 {updated.intervalDays ?? 1} 天</span>
          <span>已复习 {updated.repetitions ?? 0} 次</span>
          {updated.mastered && (
            <span className="rounded-full bg-[var(--brand-soft)] px-3 py-1 font-medium text-[var(--brand)]">
              已掌握
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[1.7rem] border border-stone-900/10 bg-white/80 p-5">
      <div className="text-xs uppercase tracking-[0.24em] text-stone-500">
        {item.levelCode} / {item.sectionCode} / {item.setSlug}
      </div>

      <QuestionBody
        itemId={item.itemId}
        question={question}
        showAnswer={showAnswer}
        onToggleAnswer={() => setShowAnswer((prev) => !prev)}
      />

      {/* SRS 状态行 */}
      <div className="mt-4 flex flex-wrap gap-3 text-xs text-stone-500">
        <span>
          到期：
          <span
            className={
              !item.dueAt || new Date(item.dueAt) <= new Date()
                ? "font-medium text-red-600"
                : "text-stone-600"
            }
          >
            {formatDue(item.dueAt)}
          </span>
        </span>
        <span>已复习 {item.repetitions ?? 0} 次</span>
        <span>
          状态：
          {item.mastered ? (
            <span className="font-medium text-green-600">已掌握</span>
          ) : (
            <span className="font-medium text-amber-600">待复习</span>
          )}
        </span>
      </div>

      {state.status === "error" && (
        <div role="alert" className="mt-3 rounded-xl bg-red-50 px-4 py-2 text-xs text-red-700">
          {state.message}
        </div>
      )}

      {/* 评级按钮组 */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {GRADE_CONFIG.map(({ grade, label, description, className }) => (
          <button
            key={grade}
            type="button"
            disabled={isBusy}
            onClick={() => handleGrade(grade)}
            className={`rounded-2xl px-3 py-2.5 text-center text-xs transition-colors disabled:opacity-50 ${className}`}
          >
            <div className="font-medium">{label}</div>
            <div className="mt-0.5 opacity-70">{description}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

export function MistakeSummaryCard({
  item,
  question,
}: {
  item: MistakeEntry;
  question?: MistakeQuestionSnapshot | null;
}) {
  const [showAnswer, setShowAnswer] = useState(false);

  return (
    <div className="rounded-[1.7rem] border border-stone-900/10 bg-white/80 p-5">
      <div className="text-xs uppercase tracking-[0.24em] text-stone-500">
        {item.levelCode} / {item.sectionCode} / {item.setSlug}
      </div>

      <QuestionBody
        itemId={item.itemId}
        question={question}
        showAnswer={showAnswer}
        onToggleAnswer={() => setShowAnswer((prev) => !prev)}
      />

      <div className="mt-4 flex flex-wrap gap-3 text-xs text-stone-500">
        <span>
          状态：
          {item.mastered ? (
            <span className="font-medium text-green-600">已掌握</span>
          ) : (
            <span className="font-medium text-amber-600">学习中</span>
          )}
        </span>
        {item.repetitions !== undefined && <span>已复习 {item.repetitions} 次</span>}
        {item.dueAt && (
          <span>
            下次复习：
            {new Date(item.dueAt).toLocaleDateString("zh-CN", {
              month: "short",
              day: "numeric",
            })}
          </span>
        )}
      </div>
    </div>
  );
}
