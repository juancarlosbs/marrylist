import { supabasePublic } from "./supabase";
import { formatDonorDate, type Donor, type Gift } from "./gifts";

type Row = {
  id: string;
  name: string;
  description: string;
  image_url: string | null;
  type: "vaquinha" | "item";
  goal_cents: number | null;
  price_cents: number | null;
  store_url: string | null;
  contributions: {
    guest_name: string;
    message: string;
    amount_cents: number;
    created_at: string;
  }[];
  reservations: { guest_name: string; message: string; created_at: string } | null;
};

const SELECT =
  "*, contributions(guest_name, message, amount_cents, created_at), reservations(guest_name, message, created_at)";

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

function toDonors(r: Row): Donor[] {
  if (r.type === "vaquinha") {
    return r.contributions.map((c) => ({
      name: c.guest_name,
      message: c.message,
      date: formatDonorDate(c.created_at),
      amount: c.amount_cents / 100,
    }));
  }
  return r.reservations
    ? [
        {
          name: r.reservations.guest_name,
          message: r.reservations.message,
          date: formatDonorDate(r.reservations.created_at),
        },
      ]
    : [];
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

export async function fetchGiftWithDonors(
  id: string
): Promise<{ gift: Gift; donors: Donor[] } | null> {
  const { data, error } = await supabasePublic()
    .from("gifts")
    .select(SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error?.code === "22P02") return null;
  if (error) throw error;
  if (!data) return null;
  const row = data as Row;
  return { gift: toGift(row), donors: toDonors(row) };
}
