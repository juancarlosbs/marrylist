export function parseAmountToCents(input: string): number {
  const hasThousandsSeparator = input.includes(".") && input.includes(",");
  const normalized = hasThousandsSeparator
    ? input.replace(/\./g, "").replace(",", ".")
    : input.replace(",", ".");
  return Math.round(Number(normalized) * 100);
}

export function formatAmountInput(reais: number): string {
  return reais.toFixed(2).replace(".", ",");
}
