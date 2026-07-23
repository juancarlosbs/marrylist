export function parseAmountToCents(input: string): number {
  return Math.round(Number(input.replace(",", ".")) * 100);
}

export function formatAmountInput(reais: number): string {
  return reais.toFixed(2).replace(".", ",");
}
