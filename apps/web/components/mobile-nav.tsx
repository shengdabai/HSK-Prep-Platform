"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import type { AppUser } from "@hsk/shared";

const MOBILE_LINKS = [
  { href: "/levels", label: "HSK 级别" },
  { href: "/practice/mock-exams", label: "整卷模考" },
  { href: "/practice/sets", label: "专项练习" },
  { href: "/mistakes", label: "错题本" },
  { href: "/pricing", label: "价格与 1v1" },
];

export function MobileNav({ user }: { user?: AppUser | null }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="mobile-nav-drawer"
        aria-label={open ? "关闭导航菜单" : "打开导航菜单"}
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--surface-border-strong)] bg-[var(--surface)] px-3 text-xs font-medium text-stone-800"
      >
        {open ? "关闭" : "菜单"}
      </button>

      {open ? (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-label="移动端导航菜单"
          className="absolute inset-x-0 top-[calc(100%+1px)] z-50 border-b border-[var(--surface-border-strong)] bg-[var(--bg-raised)] px-6 py-5 shadow-[var(--shadow-lg)]"
        >
          <nav aria-label="Mobile navigation" className="grid gap-1.5">
            {MOBILE_LINKS.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className="flex min-h-[44px] items-center rounded-xl px-4 text-sm font-medium text-stone-800 hover:bg-[var(--bg-subtle)]"
              >
                {label}
              </Link>
            ))}
          </nav>

          <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--surface-border)] pt-4">
            {user ? (
              <Link
                href="/account"
                onClick={() => setOpen(false)}
                className="btn btn-primary w-full justify-center text-xs"
              >
                进入账户（{user.fullName}）
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="btn btn-ghost flex-1 justify-center text-xs"
                >
                  登录
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setOpen(false)}
                  className="btn btn-primary flex-1 justify-center text-xs"
                >
                  免费开始
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
