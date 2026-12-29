"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { safeRedirectPath } from "@/lib/redirect-target";

type Mode = "login" | "signup";

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPending, startTransition] = useTransition();

  const busy = isSubmitting || isPending;

  async function handleSubmit(formData: FormData) {
    if (isSubmitting) return;
    setError(null);
    setIsSubmitting(true);

    const payload = {
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      fullName: String(formData.get("fullName") ?? ""),
    };

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      let data: { error?: string } = {};
      try {
        data = (await response.json()) as { error?: string };
      } catch {
        // 非 JSON 响应走下方统一错误处理
      }

      if (response.status === 403) {
        setError(data.error ?? "权限不足，无法执行该操作。");
        return;
      }

      if (!response.ok) {
        setError(data.error ?? "请求失败，请重试。");
        return;
      }

      const safeNext = safeRedirectPath(searchParams.get("next"));
      startTransition(() => {
        router.push(safeNext);
        router.refresh();
      });
    } catch {
      setError("网络连接异常，请检查网络后重试。");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      action={(formData) => {
        void handleSubmit(formData);
      }}
      className="grid gap-4"
    >
      {mode === "signup" ? (
        <label className="grid gap-2">
          <span className="text-sm text-stone-600">姓名</span>
          <input
            required
            name="fullName"
            autoComplete="name"
            className="rounded-3xl border border-stone-900/10 bg-white px-4 py-3 focus:border-stone-900/30"
            placeholder="Your name"
          />
        </label>
      ) : null}

      <label className="grid gap-2">
        <span className="text-sm text-stone-600">邮箱</span>
        <input
          required
          type="email"
          name="email"
          autoComplete="email"
          className="rounded-3xl border border-stone-900/10 bg-white px-4 py-3 focus:border-stone-900/30"
          placeholder="you@example.com"
        />
      </label>

      <label className="grid gap-2">
        <span className="text-sm text-stone-600">密码</span>
        <input
          required
          type="password"
          name="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          className="rounded-3xl border border-stone-900/10 bg-white px-4 py-3 focus:border-stone-900/30"
          placeholder={mode === "login" ? "Enter your password" : "At least 6 characters"}
        />
      </label>

      <button
        type="submit"
        disabled={busy}
        className="mt-2 rounded-full bg-[var(--brand)] px-5 py-3 text-sm font-medium text-[var(--brand-soft)] disabled:opacity-70"
      >
        {busy ? "提交中..." : mode === "login" ? "登录" : "注册"}
      </button>

      {error ? (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </form>
  );
}
