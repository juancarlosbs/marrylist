export type Gift = {
  id: string;
  name: string;
  description: string;
  image: string;
  type: "vaquinha" | "item";
  goal?: number;
  raised?: number;
  contributions?: number;
  price?: number;
  reservedBy?: string;
  storeUrl?: string;
};

export const couple = {
  names: "Júlia & Marcos",
  monogram: "J ♥ M",
  date: "12 DE SETEMBRO DE 2026",
};

export function brl(value: number, cents = false) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  });
}
