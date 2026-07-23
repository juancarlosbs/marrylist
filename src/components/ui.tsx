import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function Button({
  children,
  variant = "primary",
  href,
  type,
}: {
  children: React.ReactNode;
  variant?: "primary" | "secondary";
  href?: string;
  type?: "submit" | "button";
}) {
  const cls =
    variant === "primary"
      ? "flex h-[52px] w-full items-center justify-center rounded-full bg-[var(--accent)] text-[15px] font-semibold text-white"
      : "flex h-[52px] w-full items-center justify-center rounded-full border border-[var(--accent)] text-[15px] font-semibold text-[var(--accent)]";
  if (href) {
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type ?? "button"} className={cls}>
      {children}
    </button>
  );
}

export function Field({
  label,
  placeholder,
  type = "text",
  name,
}: {
  label: string;
  placeholder: string;
  type?: string;
  name?: string;
}) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-[13px] font-medium">{label}</span>
      <input
        type={type}
        name={name}
        placeholder={placeholder}
        className="h-[50px] rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-4 text-sm placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
      />
    </label>
  );
}

export function BackNav({ title, href = "/" }: { title: string; href?: string }) {
  return (
    <nav className="flex items-center gap-3 py-6">
      <Link href={href} aria-label="Voltar">
        <ArrowLeft className="h-[22px] w-[22px]" />
      </Link>
      <span className="text-[15px] font-semibold">{title}</span>
    </nav>
  );
}

export function ProgressBar({
  raised,
  goal,
  className = "",
}: {
  raised: number;
  goal: number;
  className?: string;
}) {
  const pct = Math.min(100, Math.round((raised / goal) * 100));
  return (
    <div className={`h-1.5 w-full rounded-full bg-[#efe6dc] ${className}`}>
      <div
        className="h-full rounded-full bg-[var(--accent)]"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function StatusPill({ reserved }: { reserved: boolean }) {
  return (
    <span
      className={
        reserved
          ? "rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--accent)]"
          : "rounded-full bg-[var(--sage-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--sage-text)]"
      }
    >
      {reserved ? "Reservado" : "Disponível"}
    </span>
  );
}
