"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase";

export async function confirmContribution(formData: FormData) {
  const giftId = String(formData.get("giftId") ?? "");
  const amountCents = Number(formData.get("amountCents"));
  const guestName = String(formData.get("guestName") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  if (!giftId || !guestName || !Number.isInteger(amountCents) || amountCents <= 0) {
    throw new Error("Invalid contribution");
  }
  const { error } = await supabaseAdmin().from("contributions").insert({
    gift_id: giftId,
    guest_name: guestName,
    message,
    amount_cents: amountCents,
  });
  if (error) throw error;
  revalidatePath("/");
  redirect("/obrigado");
}

export async function reserveGift(
  _prev: { error: string } | null,
  formData: FormData
) {
  const giftId = String(formData.get("giftId") ?? "");
  const guestName = String(formData.get("guestName") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  if (!giftId || !guestName) return { error: "Preencha seu nome." };
  const { error } = await supabaseAdmin().from("reservations").insert({
    gift_id: giftId,
    guest_name: guestName,
    message,
  });
  if (error?.code === "23505") {
    return { error: "Esse presente acabou de ser reservado por outra pessoa." };
  }
  if (error) throw error;
  revalidatePath("/");
  redirect("/obrigado");
}
