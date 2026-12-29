"use client";

import { useState, useSyncExternalStore } from "react";

function subscribeOnlineStatus(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot() {
  return typeof navigator !== "undefined" ? navigator.onLine : true;
}

function getServerSnapshot() {
  return true;
}

export function OfflineBanner() {
  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    getOnlineSnapshot,
    getServerSnapshot,
  );
  const [checkedAt, setCheckedAt] = useState<string | null>(null);

  if (isOnline) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950"
    >
      <div className="page-wrapper flex flex-wrap items-center justify-between gap-2">
        <span>
          当前处于离线状态（断网）：正在进行的作答已暂存在本机，恢复网络后将自动或手动重试同步。
          {checkedAt ? `（上次检测：${checkedAt}）` : ""}
        </span>
        <button
          type="button"
          onClick={() => {
            if (typeof navigator !== "undefined" && navigator.onLine) {
              window.dispatchEvent(new Event("online"));
            } else {
              setCheckedAt(new Date().toLocaleTimeString("zh-CN", { hour12: false }));
            }
          }}
          className="rounded-full border border-amber-500/60 bg-white/80 px-3 py-1 font-medium text-amber-900 hover:bg-white"
        >
          重新检测网络
        </button>
      </div>
    </div>
  );
}
