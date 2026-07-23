"use client";

import { useState } from "react";
import { Camera, Pencil } from "lucide-react";
import { Button, Field } from "@/components/ui";
import { formatAmountInput } from "@/lib/money";
import type { Gift } from "@/lib/gifts";
import { updateGift } from "@/app/noivos/(private)/actions";

export function EditGiftForm({ gift }: { gift: Gift }) {
  const [photoName, setPhotoName] = useState<string | null>(null);
  const amount = gift.type === "vaquinha" ? gift.goal : gift.price;
  const PhotoIcon = gift.image ? Pencil : Camera;

  return (
    <form action={updateGift} className="flex flex-col gap-5">
      <input type="hidden" name="giftId" value={gift.id} />
      <input type="hidden" name="type" value={gift.type} />
      <input type="hidden" name="currentImageUrl" value={gift.image} />

      <label className="relative flex h-[150px] cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-[20px] bg-[var(--accent-soft)]">
        <input
          type="file"
          name="photo"
          accept="image/*"
          className="sr-only"
          onChange={(e) => setPhotoName(e.target.files?.[0]?.name ?? null)}
        />
        {gift.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={gift.image}
            alt={gift.name}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <span
          className={`relative z-10 flex flex-col items-center gap-2 ${
            gift.image ? "text-white" : "text-[var(--accent)]"
          }`}
        >
          <PhotoIcon className="h-7 w-7" />
          <span className="text-[13px] font-medium">
            {photoName ?? (gift.image ? "Trocar foto" : "Adicionar foto")}
          </span>
        </span>
      </label>

      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-medium">Tipo de presente</span>
        <div className="flex gap-1 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-1 opacity-60">
          {(
            [
              ["vaquinha", "Vaquinha"],
              ["item", "Item físico"],
            ] as const
          ).map(([key, label]) => (
            <span
              key={key}
              className={
                gift.type === key
                  ? "flex h-10 flex-1 items-center justify-center rounded-[10px] bg-[var(--accent)] text-[13px] font-semibold text-white"
                  : "flex h-10 flex-1 items-center justify-center rounded-[10px] text-[13px] text-[var(--text-secondary)]"
              }
            >
              {label}
            </span>
          ))}
        </div>
      </div>

      <Field label="Nome do presente" name="name" placeholder="Nome do presente" defaultValue={gift.name} />
      <Field
        label={gift.type === "vaquinha" ? "Meta da vaquinha" : "Preço"}
        name="amount"
        placeholder="R$ 0,00"
        defaultValue={formatAmountInput(amount ?? 0)}
      />
      {gift.type === "item" && (
        <Field
          label="Link da loja"
          name="storeUrl"
          placeholder="https://..."
          defaultValue={gift.storeUrl ?? ""}
        />
      )}

      <label className="flex flex-col gap-2">
        <span className="text-[13px] font-medium">Descrição (opcional)</span>
        <textarea
          name="description"
          defaultValue={gift.description}
          className="h-24 resize-none rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 text-sm placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
        />
      </label>

      <Button type="submit">Salvar alterações</Button>
    </form>
  );
}
