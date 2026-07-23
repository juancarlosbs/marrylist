import { supabasePublic } from "./supabase";
import type { Gift } from "./gifts";

type Row = {
  id: string;
  name: string;
  description: string;
  image_url: string | null;
  type: "vaquinha" | "item";
  goal_cents: number | null;
  price_cents: number | null;
  store_url: string | null;
  contributions: { amount_cents: number }[];
  reservations: { guest_name: string } | null;
};

const SELECT = "*, contributions(amount_cents), reservations(guest_name)";

function toGift(r: Row): Gift {
  return {
    id: r.id,
    name: r.name,
    description: r.description,
    image: r.image_url ?? "",
    type: r.type,
    goal: r.goal_cents != null ? r.goal_cents / 100 : undefined,
    raised: r.contributions.reduce((s, c) => s + c.amount_cents, 0) / 100,
    contributions: r.contributions.length,
    price: r.price_cents != null ? r.price_cents / 100 : undefined,
    storeUrl: r.store_url ?? undefined,
    reservedBy: r.reservations?.guest_name,
  };
}

export async function fetchGifts(): Promise<Gift[]> {
  const { data, error } = await supabasePublic()
    .from("gifts")
    .select(SELECT)
    .order("created_at");
  if (error) throw error;
  return (data as Row[]).map(toGift);
}

export async function fetchGift(id: string): Promise<Gift | null> {
  const { data, error } = await supabasePublic()
    .from("gifts")
    .select(SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error?.code === "22P02") return null; // invalid uuid -> treat as not found
  if (error) throw error;
  return data ? toGift(data as Row) : null;
}
