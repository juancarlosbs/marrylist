import { notFound } from "next/navigation";
import { Copy, Heart, QrCode, ShieldCheck } from "lucide-react";
import { brl } from "@/lib/gifts";
import { fetchGift } from "@/lib/data";
import { BackNav, Button } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function PixPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const gift = await fetchGift(id);
  if (!gift || gift.type !== "vaquinha") notFound();

  return (
    <div className="flex flex-col gap-5">
      <BackNav title="Pagamento PIX" href={`/presente/${gift.id}`} />

      <div className="flex items-center gap-3 rounded-2xl bg-[var(--accent-soft)] p-4">
        <div className="flex flex-1 flex-col gap-0.5">
          <span className="text-xs text-[var(--text-secondary)]">
            Contribuição para {gift.name}
          </span>
          <span className="font-heading text-[26px]">{brl(100, true)}</span>
        </div>
        <Heart className="h-[22px] w-[22px] text-[var(--accent)]" />
      </div>

      <div className="flex flex-col items-center gap-3.5 rounded-[20px] bg-[var(--surface)] p-6 shadow-[0_2px_8px_rgba(62,50,46,0.08)]">
        <span className="text-[13px] text-[var(--text-secondary)]">
          Escaneie o QR code no app do seu banco
        </span>
        {/* ponytail: placeholder icon; render a real PIX QR when payments land */}
        <QrCode className="h-[180px] w-[180px]" strokeWidth={1.5} />
        <div className="flex w-full items-center gap-3">
          <span className="h-px flex-1 bg-[var(--border)]" />
          <span className="text-[11px] text-[var(--text-secondary)]">
            ou copie o código
          </span>
          <span className="h-px flex-1 bg-[var(--border)]" />
        </div>
        <button className="flex w-full items-center gap-2.5 rounded-xl bg-[var(--bg)] px-3.5 py-3">
          <span className="flex-1 truncate text-left text-xs text-[var(--text-secondary)]">
            00020126580014br.gov.bcb.pix0136a1b2...
          </span>
          <Copy className="h-[18px] w-[18px] shrink-0 text-[var(--accent)]" />
        </button>
      </div>

      <div className="flex items-center justify-center gap-2.5">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--sage)]" />
        <span className="text-xs text-[var(--text-secondary)]">
          Após o pagamento, sua contribuição aparece na vaquinha
        </span>
      </div>

      <Button href="/obrigado">Já fiz o PIX</Button>
    </div>
  );
}
