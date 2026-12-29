"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const DEBOUNCE_MS = 350;
const MAX_WRITTEN_CHARS = 2000;

type WriteInputProps = {
  questionId: string;
  answer: string | undefined;
  submitted: boolean;
  rows: number;
  placeholder: string;
  onAnswer: (id: string, val: string) => void;
};

function WriteInputField({
  questionId,
  answer,
  submitted,
  rows,
  placeholder,
  onAnswer,
}: WriteInputProps) {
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
    <div className="space-y-2">
      <textarea
        disabled={submitted}
        maxLength={MAX_WRITTEN_CHARS}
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
          if (e.nativeEvent.isComposing || isComposingRef.current || e.keyCode === 229) {
            return;
          }
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            flushNow(latestDraftRef.current);
          }
        }}
        onBlur={() => {
          flushNow(latestDraftRef.current);
        }}
        rows={rows}
        placeholder={placeholder}
        className="w-full resize-y rounded-2xl border border-stone-200 bg-white px-5 py-4 text-lg leading-8 text-stone-900 placeholder:text-stone-400 focus-visible:border-[var(--brand)] focus-visible:ring-2 focus-visible:ring-[var(--brand)]/20 disabled:bg-stone-50 disabled:opacity-70"
      />
      <div className="flex items-center justify-between text-xs text-stone-500">
        <span>支持中文输入法（拼音选词完成后自动保存）</span>
        <span className="tabular-nums">
          {displayValue.length} / {MAX_WRITTEN_CHARS} 字
        </span>
      </div>
    </div>
  );
}

/** write_char / write_sentence / write_essay: CJK IME safe debounced textarea */
export function WriteInput(props: WriteInputProps) {
  return <WriteInputField key={props.questionId} {...props} />;
}
