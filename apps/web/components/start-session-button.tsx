"use client";

import { startTransition, useState } from "react";
import { useRouter } from "next/navigation";

export function StartSessionButton({
  setId,
  mode,
}: {
  setId: string;
  mode: "mock_exam" | "practice_set";
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleStart() {
    if (pending) return;
    setPending(true);
    setError(null);

    try {
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ setIdOrSlug: setId, mode }),
      });

      let data: { sessionId?: string; error?: string } = {};
      try {
        data = (await response.json()) as { sessionId?: string; error?: string };
      } catch {
        // 非 JSON 响应走下方统一错误处理
      }

      if (response.status === 403) {
        setPending(false);
        setError(data.error ?? "当前套餐无权限访问该套卷，请先升级解锁。");
        return;
      }

      if (!response.ok || !data.sessionId) {
        setPending(false);
        setError(data.error ?? "无法创建答题会话，请稍后重试。");
        return;
      }

      startTransition(() => {
        router.push(`/session/${data.sessionId}`);
      });
    } catch {
      setPending(false);
      setError("网络连接异常，无法创建答题会话，请检查网络后重试。");
    }
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => {
          void handleStart();
        }}
        disabled={pending}
        className="rounded-full bg-[var(--brand)] px-6 py-3 text-sm font-medium text-[var(--brand-soft)] disabled:opacity-70"
      >
        {pending ? "正在创建会话..." : "开始答题"}
      </button>
      {error ? (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
