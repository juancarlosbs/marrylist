import Link from "next/link";
import { notFound } from "next/navigation";
import { SquarePen } from "lucide-react";
import { brl } from "@/lib/gifts";
import { fetchGiftWithDonors } from "@/lib/data";
import { BackNav, DonorRow, ProgressBar, StatusPill } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function AdminGiftPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await fetchGiftWithDonors(id);
  if (!result) notFound();
  const { gift, donors } = result;
  const isVaquinha = gift.type === "vaquinha";

  return (
    <div className="flex flex-col gap-5">
      <BackNav
        title="Presente"
        href="/noivos"
        action={
          <Link
            href={`/noivos/presente/${gift.id}/editar`}
            aria-label="Editar presente"
          >
            <SquarePen className="h-5 w-5" />
          </Link>
        }
      />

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
            <StatusPill reserved={!!gift.reservedBy} />
          </div>
        )}
      </div>

      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
        {gift.description}
      </p>

      {isVaquinha && (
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
      )}

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Doadores</h2>
          <span className="text-[13px] text-[var(--text-secondary)]">
            {donors.length}
          </span>
        </div>
        {donors.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">
            Ainda não há doadores.
          </p>
        ) : (
          donors.map((donor, i) => <DonorRow key={i} donor={donor} />)
        )}
      </section>
    </div>
  );
}
