"use client";

import { Copy } from "lucide-react";

export function CopyButton({ payload }: { payload: string }) {
  return (
    <button
      type="button"
      onClick={() => navigator.clipboard.writeText(payload)}
      className="flex w-full items-center gap-2.5 rounded-xl bg-[var(--bg)] px-3.5 py-3"
    >
      <span className="flex-1 truncate text-left text-xs text-[var(--text-secondary)]">
        {payload}
      </span>
      <Copy className="h-[18px] w-[18px] shrink-0 text-[var(--accent)]" />
    </button>
  );
}
