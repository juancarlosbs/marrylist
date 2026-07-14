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

// ponytail: mock data in memory; swap for a database when persistence lands
export const gifts: Gift[] = [
  {
    id: "lua-de-mel",
    name: "Lua de mel em Paris",
    description:
      "Ajude a realizar o nosso sonho de conhecer Paris juntos. Cada contribuição nos leva mais perto da Torre Eiffel!",
    image:
      "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800&q=80",
    type: "vaquinha",
    goal: 8000,
    raised: 3120,
    contributions: 14,
  },
  {
    id: "cozinha-nova",
    name: "Nossa cozinha nova",
    description:
      "Queremos montar a cozinha dos nossos sonhos para receber vocês em casa.",
    image:
      "https://images.unsplash.com/photo-1556911220-bff31c812dba?w=800&q=80",
    type: "vaquinha",
    goal: 5000,
    raised: 4250,
    contributions: 21,
  },
  {
    id: "jogo-panelas",
    name: "Jogo de panelas",
    description:
      "Um jogo de panelas de inox para os nossos primeiros jantares em casa. Ao reservar, esse presente fica no seu nome e você o entrega como preferir.",
    image:
      "https://images.unsplash.com/photo-1584990347449-a2d4c2c044ea?w=800&q=80",
    type: "item",
    price: 450,
    storeUrl: "https://amazon.com.br/jogo-panelas-inox",
  },
  {
    id: "air-fryer",
    name: "Air fryer",
    description: "Para os jantares rápidos de quarta-feira.",
    image:
      "https://images.unsplash.com/photo-1626074353765-517a681e40be?w=800&q=80",
    type: "item",
    price: 620,
    reservedBy: "Ana Souza",
    storeUrl: "https://amazon.com.br/air-fryer",
  },
];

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
