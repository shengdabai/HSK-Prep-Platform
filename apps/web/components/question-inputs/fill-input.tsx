"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { McInput } from "./mc-input";
import type { DisplayQuestion } from "./shared";

const DEBOUNCE_MS = 350;
const MAX_FILL_CHARS = 2000;

function FillTextField({
  questionId,
  answer,
  submitted,
  onAnswer,
}: {
  questionId: string;
  answer: string | undefined;
  submitted: boolean;
  onAnswer: (id: string, val: string) => void;
}) {
  const [draft, setDraft] = useState(answer ?? "");
  const isComposingRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestDraftRef = useRef(answer ?? "");
  const lastEmittedRef = useRef(answer ?? "");
  const onAnswerRef = useRef(onAnswer);

  useEffect(() => {
    onAnswerRef.current = onAnswer;
  }, [onAnswer]);

  const clearPendingTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const flushNow = useCallback(
    (value: string) => {
      clearPendingTimer();
      if (submitted || isComposingRef.current) return;
      if (value === lastEmittedRef.current) return;
      lastEmittedRef.current = value;
      onAnswerRef.current(questionId, value);
    },
    [clearPendingTimer, questionId, submitted],
  );

  const scheduleEmit = useCallback(
    (value: string) => {
      clearPendingTimer();
      if (submitted || isComposingRef.current) return;
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        if (!isComposingRef.current && value !== lastEmittedRef.current) {
          lastEmittedRef.current = value;
          onAnswerRef.current(questionId, value);
        }
      }, DEBOUNCE_MS);
    },
    [clearPendingTimer, questionId, submitted],
  );

  useEffect(() => {
    return () => {
      clearPendingTimer();
      if (
        !submitted &&
        !isComposingRef.current &&
        latestDraftRef.current !== lastEmittedRef.current &&
        latestDraftRef.current.trim().length > 0
      ) {
        lastEmittedRef.current = latestDraftRef.current;
        onAnswerRef.current(questionId, latestDraftRef.current);
      }
    };
  }, [clearPendingTimer, questionId, submitted]);

  const displayValue = submitted ? (answer ?? draft) : draft;

  return (
    <input
      type="text"
      disabled={submitted}
      maxLength={MAX_FILL_CHARS}
      value={displayValue}
      onCompositionStart={() => {
        isComposingRef.current = true;
        clearPendingTimer();
      }}
      onCompositionEnd={(e) => {
        isComposingRef.current = false;
        const next = e.currentTarget.value;
        latestDraftRef.current = next;
        setDraft(next);
        scheduleEmit(next);
      }}
      onChange={(e) => {
        const next = e.target.value;
        latestDraftRef.current = next;
        setDraft(next);
        const nativeComposing = Boolean((e.nativeEvent as InputEvent).isComposing);
        if (!isComposingRef.current && !nativeComposing) {
          scheduleEmit(next);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.nativeEvent.isComposing && !isComposingRef.current && e.keyCode !== 229) {
          e.preventDefault();
          flushNow(latestDraftRef.current);
        }
      }}
      onBlur={() => {
        flushNow(latestDraftRef.current);
      }}
      placeholder="请输入听到的答案"
      className="w-full rounded-2xl border border-stone-200 bg-white px-5 py-4 text-lg text-stone-900 placeholder:text-stone-400 focus-visible:border-[var(--brand)] focus-visible:ring-2 focus-visible:ring-[var(--brand)]/20 disabled:bg-stone-50 disabled:opacity-70"
    />
  );
}

/** fill: 选词填空复用 MC UI;无选项的听后填空(L_LONG_FILL)用 CJK IME 安全文本输入框 */
export function FillInput({
  questionId,
  options,
  answer,
  submitted,
  correctOptionId,
  onAnswer,
}: {
  questionId: string;
  options: DisplayQuestion["options"];
  answer: string | undefined;
  submitted: boolean;
  correctOptionId?: string | null;
  onAnswer: (id: string, val: string) => void;
}) {
  // 无选项填空(如听后填空):答案为自由文本,按 answerText 判分,渲染单行文本输入。
  if (!options || options.length === 0) {
    return (
      <FillTextField
        key={questionId}
        questionId={questionId}
        answer={answer}
        submitted={submitted}
        onAnswer={onAnswer}
      />
    );
  }
  return (
    <McInput
      questionId={questionId}
      options={options}
      answer={answer}
      submitted={submitted}
      correctOptionId={correctOptionId}
      onAnswer={onAnswer}
    />
  );
}
