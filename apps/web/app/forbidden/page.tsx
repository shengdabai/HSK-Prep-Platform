import type { Metadata } from "next";
import Link from "next/link";

import { getCurrentUser } from "@/lib/auth";
import { CONTACT_EMAIL } from "@/lib/commercial-offers";
import { SiteShell } from "@/components/site-shell";

export const metadata: Metadata = {
  title: "403 Forbidden — 权限不足",
  description: "当前账户无权限访问请求的页面或操作。",
  robots: { index: false, follow: false },
};

export default async function ForbiddenPage() {
  const user = await getCurrentUser();

  return (
    <SiteShell user={user}>
      <div className="mx-auto flex min-h-[65vh] max-w-2xl items-center justify-center px-6 py-16">
        <div
          role="alert"
          data-state="permission_denied"
          className="w-full rounded-[2rem] border border-stone-900/10 bg-white/85 p-8 text-center shadow-[0_24px_60px_rgba(34,22,8,0.08)] md:p-10"
        >
          <div className="eyebrow text-[var(--brand)]">HTTP 403 · Forbidden</div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-stone-950">
            权限不足，无法访问该页面
          </h1>
          <p className="mt-4 text-sm leading-7 text-stone-600">
            你请求的页面需要审核员/管理员权限或对应套餐授权。如你认为这是误判，请切换对应账户登录，或联系{" "}
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="font-medium text-[var(--brand)] underline underline-offset-4"
            >
              {CONTACT_EMAIL}
            </a>
            。
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/" className="btn btn-primary text-sm">
              返回首页
            </Link>
            <Link href={user ? "/account" : "/login"} className="btn btn-ghost text-sm">
              {user ? "返回我的账户" : "切换账户登录"}
            </Link>
            <Link href="/pricing" className="btn btn-ghost-soft text-sm">
              查看方案与权限
            </Link>
          </div>
        </div>
      </div>
    </SiteShell>
  );
}
