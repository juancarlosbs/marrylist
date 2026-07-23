"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isValidSession, SESSION_COOKIE } from "@/lib/session";
import { supabaseAdmin } from "@/lib/supabase";
import { parseAmountToCents } from "@/lib/money";

async function assertAdmin() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!isValidSession(token, process.env.SESSION_SECRET!)) {
    throw new Error("Unauthorized");
  }
}

export async function createGift(formData: FormData) {
  await assertAdmin();
  const type = formData.get("type") === "vaquinha" ? "vaquinha" : "item";
  const name = String(formData.get("name") ?? "").trim();
  const amount = parseAmountToCents(String(formData.get("amount") ?? "0"));
  if (!name || !(amount > 0)) throw new Error("Invalid gift");

  const admin = supabaseAdmin();
  let image_url: string | null = null;
  const photo = formData.get("photo") as File | null;
  if (photo && photo.size > 0) {
    const path = `${crypto.randomUUID()}-${photo.name}`;
    const { error } = await admin.storage.from("gift-photos").upload(path, photo);
    if (error) throw error;
    image_url = admin.storage.from("gift-photos").getPublicUrl(path).data.publicUrl;
  }

  const { error } = await admin.from("gifts").insert({
    name,
    description: String(formData.get("description") ?? "").trim(),
    image_url,
    type,
    goal_cents: type === "vaquinha" ? amount : null,
    price_cents: type === "item" ? amount : null,
    store_url: type === "item" ? String(formData.get("storeUrl") ?? "").trim() || null : null,
  });
  if (error) throw error;
  revalidatePath("/");
  redirect("/noivos");
}

export async function deleteGift(formData: FormData) {
  await assertAdmin();
  const { error } = await supabaseAdmin()
    .from("gifts")
    .delete()
    .eq("id", String(formData.get("giftId")));
  if (error) throw error;
  revalidatePath("/");
  revalidatePath("/noivos");
}

export async function updateGift(formData: FormData) {
  await assertAdmin();
  const giftId = String(formData.get("giftId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const amount = parseAmountToCents(String(formData.get("amount") ?? "0"));
  if (!giftId || !name || !(amount > 0)) throw new Error("Invalid gift");

  const admin = supabaseAdmin();
  const { data: existing, error: fetchError } = await admin
    .from("gifts")
    .select("type")
    .eq("id", giftId)
    .single();
  if (fetchError) throw fetchError;
  const type = existing.type;

  let image_url = String(formData.get("currentImageUrl") ?? "") || null;
  const photo = formData.get("photo") as File | null;
  if (photo && photo.size > 0) {
    const path = `${crypto.randomUUID()}-${photo.name}`;
    const { error } = await admin.storage.from("gift-photos").upload(path, photo);
    if (error) throw error;
    image_url = admin.storage.from("gift-photos").getPublicUrl(path).data.publicUrl;
  }

  const { error } = await admin
    .from("gifts")
    .update({
      name,
      description: String(formData.get("description") ?? "").trim(),
      image_url,
      goal_cents: type === "vaquinha" ? amount : null,
      price_cents: type === "item" ? amount : null,
      store_url:
        type === "item" ? String(formData.get("storeUrl") ?? "").trim() || null : null,
    })
    .eq("id", giftId);
  if (error) throw error;
  revalidatePath("/");
  revalidatePath("/noivos");
  revalidatePath(`/noivos/presente/${giftId}`);
  redirect(`/noivos/presente/${giftId}`);
}
