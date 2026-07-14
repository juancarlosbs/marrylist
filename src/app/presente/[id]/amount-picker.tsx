"use client";

import { useState } from "react";

const amounts = [50, 100, 200, 500];

export function AmountPicker() {
  const [selected, setSelected] = useState(100);

  return (
    <div className="flex flex-col gap-2.5">
      <span className="text-[13px] font-medium">
        Quanto você quer contribuir?
      </span>
      <div className="flex gap-2">
        {amounts.map((v) => (
          <button
            key={v}
            onClick={() => setSelected(v)}
            className={
              selected === v
                ? "h-11 flex-1 rounded-[14px] bg-[var(--accent)] text-[13px] font-semibold text-white"
                : "h-11 flex-1 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] text-[13px] font-semibold"
            }
          >
            R$ {v}
          </button>
        ))}
      </div>
    </div>
  );
}
