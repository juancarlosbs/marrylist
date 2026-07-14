"use client";

import { useState } from "react";
import { Camera } from "lucide-react";
import { BackNav, Button, Field } from "@/components/ui";

export default function NewGiftPage() {
  const [type, setType] = useState<"vaquinha" | "item">("item");

  return (
    <div className="flex flex-col gap-5">
      <BackNav title="Adicionar presente" href="/noivos" />

      <button className="flex h-[150px] flex-col items-center justify-center gap-2 rounded-[20px] bg-[var(--accent-soft)] text-[var(--accent)]">
        <Camera className="h-7 w-7" />
        <span className="text-[13px] font-medium">Adicionar foto</span>
      </button>

      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-medium">Tipo de presente</span>
        <div className="flex gap-1 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-1">
          {(
            [
              ["vaquinha", "Vaquinha"],
              ["item", "Item físico"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setType(key)}
              className={
                type === key
                  ? "h-10 flex-1 rounded-[10px] bg-[var(--accent)] text-[13px] font-semibold text-white"
                  : "h-10 flex-1 rounded-[10px] text-[13px] text-[var(--text-secondary)]"
              }
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <Field
        label="Nome do presente"
        placeholder={
          type === "vaquinha" ? "Ex: Lua de mel em Paris" : "Ex: Jogo de panelas"
        }
      />
      <Field
        label={type === "vaquinha" ? "Meta da vaquinha" : "Preço"}
        placeholder="R$ 0,00"
      />
      {type === "item" && (
        <Field label="Link da loja" placeholder="https://..." />
      )}

      <label className="flex flex-col gap-2">
        <span className="text-[13px] font-medium">Descrição (opcional)</span>
        <textarea
          placeholder="Conte por que esse presente é especial"
          className="h-24 resize-none rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 text-sm placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
        />
      </label>

      <Button href="/noivos">Salvar presente</Button>
    </div>
  );
}
