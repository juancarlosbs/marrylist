import { notFound } from "next/navigation";
import { ExternalLink, Gift as GiftIcon, ShoppingBag } from "lucide-react";
import { brl } from "@/lib/gifts";
import { fetchGift } from "@/lib/data";
import { BackNav, Button, Field, ProgressBar } from "@/components/ui";
import { AmountPicker } from "./amount-picker";

export const dynamic = "force-dynamic";

export default async function GiftPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const gift = await fetchGift(id);
  if (!gift) notFound();

  const isVaquinha = gift.type === "vaquinha";

  return (
    <div className="flex flex-col gap-5">
      <BackNav title={isVaquinha ? "Vaquinha" : "Presente"} />

      {gift.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={gift.image}
          alt={gift.name}
          className="h-[190px] w-full rounded-[20px] object-cover"
        />
      ) : (
        <div className="h-[190px] w-full rounded-[20px] bg-[var(--accent-soft)]" />
      )}

      <div className="flex flex-col gap-1.5">
        <h1 className="font-heading text-[26px]">{gift.name}</h1>
        {!isVaquinha && (
          <div className="flex items-center gap-2.5">
            <span className="font-semibold text-[var(--accent)]">
              {brl(gift.price!)}
            </span>
            <span
              className={
                gift.reservedBy
                  ? "rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--accent)]"
                  : "rounded-full bg-[var(--sage-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--sage-text)]"
              }
            >
              {gift.reservedBy ? "Reservado" : "Disponível"}
            </span>
          </div>
        )}
      </div>

      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
        {gift.description}
      </p>

      {isVaquinha ? (
        <>
          <div className="flex flex-col gap-2">
            <ProgressBar raised={gift.raised!} goal={gift.goal!} className="h-2" />
            <div className="flex justify-between text-[13px]">
              <span className="font-semibold text-[var(--accent)]">
                {brl(gift.raised!)} arrecadados
              </span>
              <span className="text-[var(--text-secondary)]">
                meta {brl(gift.goal!)}
              </span>
            </div>
          </div>
          <AmountPicker />
        </>
      ) : (
        <>
          {gift.storeUrl && (
            <a
              href={gift.storeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-3.5"
            >
              <span className="flex h-[38px] w-[38px] items-center justify-center rounded-full bg-[var(--sage-soft)]">
                <ShoppingBag className="h-[18px] w-[18px] text-[var(--sage-text)]" />
              </span>
              <span className="flex flex-1 flex-col gap-0.5">
                <span className="text-[13px] font-semibold">Onde comprar</span>
                <span className="text-xs text-[var(--accent)] underline">
                  {gift.storeUrl.replace("https://", "")}
                </span>
              </span>
              <ExternalLink className="h-4 w-4 text-[var(--text-secondary)]" />
            </a>
          )}
          <div className="flex items-center gap-2.5 rounded-[14px] bg-[var(--accent-soft)] p-3.5">
            <GiftIcon className="h-[18px] w-[18px] shrink-0 text-[var(--accent)]" />
            <p className="text-xs leading-snug">
              A compra é feita por fora — aqui você só reserva para ninguém dar
              o mesmo presente.
            </p>
          </div>
        </>
      )}

      <Field label="Seu nome" placeholder="Como devemos te chamar?" />
      <Field
        label="Mensagem para os noivos (opcional)"
        placeholder="Deixe um recadinho carinhoso"
      />

      <Button href={isVaquinha ? `/presente/${gift.id}/pix` : "/obrigado"}>
        {isVaquinha ? "Contribuir com PIX" : "Reservar este presente"}
      </Button>
    </div>
  );
}
