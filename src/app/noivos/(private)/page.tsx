import Link from "next/link";
import {
  ChevronRight,
  Gift as GiftIcon,
  PiggyBank,
  Plus,
  Trash2,
} from "lucide-react";
import { brl } from "@/lib/gifts";
import { fetchGifts } from "@/lib/data";
import { ProgressBar } from "@/components/ui";
import { deleteGift } from "./actions";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const gifts = await fetchGifts();
  const raised = gifts.reduce((sum, g) => sum + (g.raised ?? 0), 0);
  const reserved = gifts.filter((g) => g.reservedBy).length;
  const items = gifts.filter((g) => g.type === "item").length;

  return (
    <div className="flex flex-col gap-6 pt-6">
      <header className="flex items-center justify-between">
        <div className="flex flex-col gap-0.5">
          <span className="text-[13px] text-[var(--text-secondary)]">
            Olá, noivos!
          </span>
          <h1 className="font-heading text-2xl">Nossa lista</h1>
        </div>
        <Link
          href="/noivos/novo"
          className="flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2.5 text-[13px] font-semibold text-white"
        >
          <Plus className="h-4 w-4" />
          Presente
        </Link>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <StatCard icon={<PiggyBank />} label="Arrecadado" value={brl(raised)} />
        <StatCard
          icon={<GiftIcon />}
          label="Reservados"
          value={`${reserved} de ${items}`}
        />
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Presentes</h2>
        {gifts.map((g) => (
          <div
            key={g.id}
            className="flex items-center gap-3 rounded-2xl bg-[var(--surface)] p-3.5"
          >
            <Link
              href={`/noivos/presente/${g.id}`}
              className="flex flex-1 items-center gap-3"
            >
              <span className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                {g.type === "vaquinha" ? (
                  <PiggyBank className="h-5 w-5" />
                ) : (
                  <GiftIcon className="h-5 w-5" />
                )}
              </span>
              <span className="flex flex-1 flex-col gap-1">
                <span className="text-sm font-semibold">{g.name}</span>
                <span className="text-xs text-[var(--text-secondary)]">
                  {g.type === "vaquinha"
                    ? `${brl(g.raised!)} de ${brl(g.goal!)} · ${g.contributions} contribuições`
                    : g.reservedBy
                      ? `Reservado por ${g.reservedBy}`
                      : "Disponível"}
                </span>
                {g.type === "vaquinha" && (
                  <ProgressBar raised={g.raised!} goal={g.goal!} />
                )}
              </span>
              <ChevronRight className="h-[18px] w-[18px] shrink-0 text-[var(--text-secondary)]" />
            </Link>
            <form action={deleteGift}>
              <input type="hidden" name="giftId" value={g.id} />
              <button
                type="submit"
                aria-label="Excluir presente"
                className="text-[var(--text-secondary)]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </form>
          </div>
        ))}
      </section>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex flex-col gap-1.5 rounded-2xl bg-[var(--surface)] p-4 shadow-[0_2px_8px_rgba(62,50,46,0.08)]">
      <span className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] [&_svg]:h-4 [&_svg]:w-4 [&_svg]:text-[var(--accent)]">
        {icon}
        {label}
      </span>
      <span className="font-heading text-[22px]">{value}</span>
    </div>
  );
}
