"use client";

import { useState } from "react";
import Link from "next/link";
import { brl, couple, gifts } from "@/lib/gifts";
import { ProgressBar } from "@/components/ui";

const filters = [
  { key: "todos", label: "Todos" },
  { key: "vaquinha", label: "Vaquinhas" },
  { key: "item", label: "Itens" },
] as const;

type FilterKey = (typeof filters)[number]["key"];

export default function Home() {
  const [filter, setFilter] = useState<FilterKey>("todos");
  const visible = gifts.filter((g) => filter === "todos" || g.type === filter);

  return (
    <div className="flex flex-col gap-7 pt-8">
      <header className="flex flex-col items-center gap-2.5 pt-6 text-center">
        <span className="font-heading text-xl italic text-[var(--accent)]">
          {couple.monogram}
        </span>
        <h1 className="font-heading text-[34px]">{couple.names}</h1>
        <p className="text-[13px] tracking-[2px] text-[var(--text-secondary)]">
          {couple.date}
        </p>
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          Sua presença é o nosso maior presente. Mas se quiser nos mimar,
          escolha algo da lista com carinho.
        </p>
      </header>

      <div className="flex gap-2">
        {filters.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={
              filter === f.key
                ? "rounded-full bg-[var(--accent)] px-[18px] py-2 text-[13px] font-semibold text-white"
                : "rounded-full border border-[var(--border)] bg-[var(--surface)] px-[18px] py-2 text-[13px] text-[var(--text-secondary)]"
            }
          >
            {f.label}
          </button>
        ))}
      </div>

      <ul className="grid grid-cols-2 gap-3">
        {visible.map((g) => (
          <li key={g.id}>
            <Link
              href={`/presente/${g.id}`}
              className="flex h-full flex-col overflow-hidden rounded-[18px] bg-[var(--surface)] shadow-[0_2px_8px_rgba(62,50,46,0.08)]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={g.image}
                alt={g.name}
                className="h-[110px] w-full object-cover"
              />
              <div className="flex flex-1 flex-col gap-2 p-3">
                <span className="text-sm font-semibold leading-tight">
                  {g.name}
                </span>
                {g.type === "vaquinha" ? (
                  <>
                    <ProgressBar raised={g.raised!} goal={g.goal!} />
                    <span className="text-xs text-[var(--text-secondary)]">
                      {brl(g.raised!)} de {brl(g.goal!)}
                    </span>
                  </>
                ) : (
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-semibold">
                      {brl(g.price!)}
                    </span>
                    <span
                      className={
                        g.reservedBy
                          ? "rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[10px] font-semibold text-[var(--accent)]"
                          : "rounded-full bg-[var(--sage-soft)] px-2.5 py-1 text-[10px] font-semibold text-[var(--sage-text)]"
                      }
                    >
                      {g.reservedBy ? "Reservado" : "Disponível"}
                    </span>
                  </div>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
