"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";

const amounts = [50, 100, 200, 500];

const inputClass =
  "h-[50px] rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-4 text-sm placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]";

export function ContributeForm({ giftId }: { giftId: string }) {
  const router = useRouter();
  const [selected, setSelected] = useState<number | null>(100);
  const [customValue, setCustomValue] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const amountCents = customValue
      ? Math.round(Number(customValue.replace(",", ".")) * 100)
      : (selected ?? 0) * 100;
    if (!Number.isFinite(amountCents) || amountCents <= 0) {
      setError("Escolha um valor válido.");
      return;
    }
    if (!name.trim()) {
      setError("Informe seu nome.");
      return;
    }
    const params = new URLSearchParams({
      valor: String(amountCents),
      nome: name.trim(),
      msg: message.trim(),
    });
    router.push(`/presente/${giftId}/pix?${params.toString()}`);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2.5">
        <span className="text-[13px] font-medium">
          Quanto você quer contribuir?
        </span>
        <div className="flex gap-2">
          {amounts.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => {
                setSelected(v);
                setCustomValue("");
              }}
              className={
                selected === v && !customValue
                  ? "h-11 flex-1 rounded-[14px] bg-[var(--accent)] text-[13px] font-semibold text-white"
                  : "h-11 flex-1 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] text-[13px] font-semibold"
              }
            >
              R$ {v}
            </button>
          ))}
        </div>
        <label className="flex flex-col gap-2">
          <span className="text-[13px] font-medium">Outro valor (R$)</span>
          <input
            type="number"
            min="1"
            step="0.01"
            placeholder="Ex: 75"
            value={customValue}
            onChange={(e) => {
              setCustomValue(e.target.value);
              setSelected(null);
            }}
            className={inputClass}
          />
        </label>
      </div>

      <label className="flex flex-col gap-2">
        <span className="text-[13px] font-medium">Seu nome</span>
        <input
          type="text"
          placeholder="Como devemos te chamar?"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputClass}
        />
      </label>

      <label className="flex flex-col gap-2">
        <span className="text-[13px] font-medium">
          Mensagem para os noivos (opcional)
        </span>
        <input
          type="text"
          placeholder="Deixe um recadinho carinhoso"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className={inputClass}
        />
      </label>

      {error && <p className="text-xs text-red-600">{error}</p>}

      <Button type="submit">Contribuir com PIX</Button>
    </form>
  );
}
