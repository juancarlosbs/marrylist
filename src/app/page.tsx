import { couple } from "@/lib/gifts";
import { fetchGifts } from "@/lib/data";
import { GiftGrid } from "./gift-grid";

export const dynamic = "force-dynamic";

export default async function Home() {
  const gifts = await fetchGifts();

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

      <GiftGrid gifts={gifts} />
    </div>
  );
}
