"use client";

import { useActionState } from "react";
import { couple } from "@/lib/gifts";
import { Button, Field } from "@/components/ui";
import { login } from "./actions";

export default function LoginPage() {
  const [state, action] = useActionState(login, null);
  return (
    <div className="flex min-h-full flex-1 flex-col items-center justify-center gap-4 py-16 text-center">
      <span className="font-heading text-[44px] italic text-[var(--accent)]">
        {couple.names
          .split(" & ")
          .map((n) => n[0])
          .join("&")}
      </span>
      <h1 className="font-heading text-2xl">Área dos noivos</h1>
      <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
        Entre com a senha para gerenciar a lista de presentes.
      </p>
      <form action={action} className="flex w-full flex-col gap-4 pt-4 text-left">
        <Field label="Senha" name="password" placeholder="••••••••" type="password" />
        {state?.error && (
          <p className="text-sm text-[var(--accent)]">{state.error}</p>
        )}
        <Button type="submit">Entrar</Button>
      </form>
    </div>
  );
}
