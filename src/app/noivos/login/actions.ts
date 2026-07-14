"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, sessionToken } from "@/lib/session";

export async function login(_prev: { error: string } | null, formData: FormData) {
  if (formData.get("password") !== process.env.ADMIN_PASSWORD) {
    return { error: "Senha incorreta." };
  }
  (await cookies()).set(SESSION_COOKIE, sessionToken(process.env.SESSION_SECRET!), {
    httpOnly: true,
    secure: true,
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });
  redirect("/noivos");
}
