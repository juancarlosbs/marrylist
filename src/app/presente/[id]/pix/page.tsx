import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { Heart, ShieldCheck } from "lucide-react";
import { brl } from "@/lib/gifts";
import { fetchGift } from "@/lib/data";
import { pixPayload } from "@/lib/pix";
import { BackNav, Button } from "@/components/ui";
import { confirmContribution } from "../actions";
import { CopyButton } from "./copy-button";

export const dynamic = "force-dynamic";

export default async function PixPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ valor?: string; nome?: string; msg?: string }>;
}) {
  const { id } = await params;
  const gift = await fetchGift(id);
  if (!gift || gift.type !== "vaquinha") notFound();

  const { valor, nome, msg } = await searchParams;
  const amountCents = Number(valor);
  if (!Number.isInteger(amountCents) || amountCents <= 0 || !nome) notFound();

  const payload = pixPayload({
    key: process.env.PIX_KEY!,
    name: process.env.PIX_RECEIVER_NAME!,
    city: process.env.PIX_RECEIVER_CITY!,
    amountCents,
  });
  const qrDataUrl = await QRCode.toDataURL(payload, { margin: 1, width: 360 });

  return (
    <div className="flex flex-col gap-5">
      <BackNav title="Pagamento PIX" href={`/presente/${gift.id}`} />

      <div className="flex items-center gap-3 rounded-2xl bg-[var(--accent-soft)] p-4">
        <div className="flex flex-1 flex-col gap-0.5">
          <span className="text-xs text-[var(--text-secondary)]">
            Contribuição para {gift.name}
          </span>
          <span className="font-heading text-[26px]">
            {brl(amountCents / 100, true)}
          </span>
        </div>
        <Heart className="h-[22px] w-[22px] text-[var(--accent)]" />
      </div>

      <div className="flex flex-col items-center gap-3.5 rounded-[20px] bg-[var(--surface)] p-6 shadow-[0_2px_8px_rgba(62,50,46,0.08)]">
        <span className="text-[13px] text-[var(--text-secondary)]">
          Escaneie o QR code no app do seu banco
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qrDataUrl} className="h-[180px] w-[180px]" alt="QR code PIX" />
        <div className="flex w-full items-center gap-3">
          <span className="h-px flex-1 bg-[var(--border)]" />
          <span className="text-[11px] text-[var(--text-secondary)]">
            ou copie o código
          </span>
          <span className="h-px flex-1 bg-[var(--border)]" />
        </div>
        <CopyButton payload={payload} />
      </div>

      <div className="flex items-center justify-center gap-2.5">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--sage)]" />
        <span className="text-xs text-[var(--text-secondary)]">
          Após o pagamento, sua contribuição aparece na vaquinha
        </span>
      </div>

      <form action={confirmContribution}>
        <input type="hidden" name="giftId" value={gift.id} />
        <input type="hidden" name="amountCents" value={amountCents} />
        <input type="hidden" name="guestName" value={nome} />
        <input type="hidden" name="message" value={msg ?? ""} />
        <input type="hidden" name="token" value={crypto.randomUUID()} />
        <Button type="submit">Já fiz o PIX</Button>
      </form>
    </div>
  );
}
