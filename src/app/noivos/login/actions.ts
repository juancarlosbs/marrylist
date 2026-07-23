"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, sessionToken } from "@/lib/session";
import { isRateLimited, recordFailedAttempt } from "@/lib/rate-limit";

export async function login(_prev: { error: string } | null, formData: FormData) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (isRateLimited(ip)) {
    return { error: "Muitas tentativas. Tente novamente em alguns minutos." };
  }
  if (formData.get("password") !== process.env.ADMIN_PASSWORD) {
    recordFailedAttempt(ip);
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
