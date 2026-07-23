"use client";

import { useState } from "react";
import { Camera } from "lucide-react";
import { BackNav, Button, Field } from "@/components/ui";
import { createGift } from "../actions";

export default function NewGiftPage() {
  const [type, setType] = useState<"vaquinha" | "item">("item");
  const [photoName, setPhotoName] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-5">
      <BackNav title="Adicionar presente" href="/noivos" />

      <form action={createGift} className="flex flex-col gap-5">
        <input type="hidden" name="type" value={type} />

        <label className="flex h-[150px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[20px] bg-[var(--accent-soft)] text-[var(--accent)]">
          <input
            type="file"
            name="photo"
            accept="image/*"
            className="sr-only"
            onChange={(e) => setPhotoName(e.target.files?.[0]?.name ?? null)}
          />
          <Camera className="h-7 w-7" />
          <span className="text-[13px] font-medium">
            {photoName ?? "Adicionar foto"}
          </span>
        </label>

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
                type="button"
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
          name="name"
          placeholder={
            type === "vaquinha" ? "Ex: Lua de mel em Paris" : "Ex: Jogo de panelas"
          }
        />
        <Field
          label={type === "vaquinha" ? "Meta da vaquinha" : "Preço"}
          name="amount"
          placeholder="R$ 0,00"
        />
        {type === "item" && (
          <Field label="Link da loja" name="storeUrl" placeholder="https://..." />
        )}

        <label className="flex flex-col gap-2">
          <span className="text-[13px] font-medium">Descrição (opcional)</span>
          <textarea
            name="description"
            placeholder="Conte por que esse presente é especial"
            className="h-24 resize-none rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 text-sm placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          />
        </label>

        <Button type="submit">Salvar presente</Button>
      </form>
    </div>
  );
}
