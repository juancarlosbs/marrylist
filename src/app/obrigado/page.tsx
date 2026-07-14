import { Heart } from "lucide-react";
import { couple } from "@/lib/gifts";
import { Button } from "@/components/ui";

export default function ThankYouPage() {
  return (
    <div className="flex min-h-full flex-1 flex-col items-center justify-center gap-5 py-16 text-center">
      <span className="flex h-24 w-24 items-center justify-center rounded-full bg-[var(--accent-soft)]">
        <Heart className="h-10 w-10 text-[var(--accent)]" />
      </span>
      <h1 className="font-heading text-[32px]">Muito obrigado!</h1>
      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
        Seu carinho vai fazer parte da nossa história. Mal podemos esperar para
        celebrar com você no grande dia!
      </p>
      <p className="font-heading text-lg italic text-[var(--accent)]">
        Com amor, {couple.names}
      </p>
      <div className="w-full pt-6">
        <Button href="/" variant="secondary">
          Voltar para a lista
        </Button>
      </div>
    </div>
  );
}
