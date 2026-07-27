"use client";

import { useActionState } from "react";
import { reserveGift } from "./actions";
import { Button, Field } from "@/components/ui";

export function ReserveForm({ giftId, token }: { giftId: string; token: string }) {
  const [state, action] = useActionState(reserveGift, null);
  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="giftId" value={giftId} />
      <input type="hidden" name="token" value={token} />
      <Field name="guestName" label="Seu nome" placeholder="Como devemos te chamar?" />
      <Field name="message" label="Mensagem para os noivos (opcional)" placeholder="Deixe um recadinho carinhoso" />
      {state?.error && (
        <p className="text-sm text-[var(--accent)]">{state.error}</p>
      )}
      <Button type="submit">Reservar este presente</Button>
    </form>
  );
}
