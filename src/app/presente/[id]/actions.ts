"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase";

export async function confirmContribution(formData: FormData) {
  const giftId = String(formData.get("giftId") ?? "");
  const amountCents = Number(formData.get("amountCents"));
  const guestName = String(formData.get("guestName") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  const token = String(formData.get("token") ?? "");
  if (!giftId || !guestName || !token || !Number.isInteger(amountCents) || amountCents <= 0) {
    throw new Error("Invalid contribution");
  }
  const { error } = await supabaseAdmin().from("contributions").insert({
    gift_id: giftId,
    guest_name: guestName,
    message,
    amount_cents: amountCents,
    client_token: token,
  });
  // 23505 = duplicate token: this contribution is already recorded (double submit)
  if (error && error.code !== "23505") throw error;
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
  const token = String(formData.get("token") ?? "");
  if (!giftId || !guestName || !token) return { error: "Preencha seu nome." };
  const db = supabaseAdmin();
  const { error } = await db.from("reservations").insert({
    gift_id: giftId,
    guest_name: guestName,
    message,
    client_token: token,
  });
  if (error?.code === "23505") {
    // Gift already reserved: same token means this guest double-submitted,
    // so treat it as success; otherwise someone else got there first.
    const { data } = await db
      .from("reservations")
      .select("client_token")
      .eq("gift_id", giftId)
      .single();
    if (data?.client_token !== token) {
      return {
        error: "Esse presente acabou de ser reservado por outra pessoa.",
      };
    }
  } else if (error) {
    throw error;
  }
  revalidatePath("/");
  redirect("/obrigado");
}
