import { notFound } from "next/navigation";
import { fetchGift } from "@/lib/data";
import { BackNav } from "@/components/ui";
import { EditGiftForm } from "./edit-gift-form";

export const dynamic = "force-dynamic";

export default async function EditGiftPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const gift = await fetchGift(id);
  if (!gift) notFound();

  return (
    <div className="flex flex-col gap-5">
      <BackNav title="Editar presente" href={`/noivos/presente/${gift.id}`} />
      <EditGiftForm gift={gift} />
    </div>
  );
}
