export interface PriceTier {
  quantity: number;
  unitPrice: number;
}

// Precio por unidad según cuántas unidades del mismo producto se llevan (sumando todos los colores)
export function unitPriceFor(basePrice: number, tiers: PriceTier[], quantity: number): number {
  const reached = tiers.filter((tier) => quantity >= tier.quantity);
  if (reached.length === 0) return basePrice;
  return reached.reduce((best, tier) => (tier.quantity > best.quantity ? tier : best)).unitPrice;
}

// Units per product in a list of lines, so price tiers count every color of the same product together
export function quantityByProduct<T>(lines: T[], productOf: (line: T) => string | number, qtyOf: (line: T) => number): Map<string | number, number> {
  const totals = new Map<string | number, number>();
  for (const line of lines) totals.set(productOf(line), (totals.get(productOf(line)) ?? 0) + qtyOf(line));
  return totals;
}

// El admin escribe los precios por cantidad como texto, una línea por escalón: "3 = 74500"
export function formatPriceTiersText(tiers: PriceTier[]): string {
  return tiers.map((tier) => `${tier.quantity} = ${tier.unitPrice}`).join('\n');
}

export function parsePriceTiersText(text: string): { tiers: PriceTier[]; invalidLines: string[] } {
  const tiers: PriceTier[] = [];
  const invalidLines: string[] = [];
  for (const line of text.split('\n').map((value) => value.trim()).filter(Boolean)) {
    // Accepts "3 = 74500", "3: 74.500" or "3 74500"; dots and commas are thousand separators
    const match = line.replace(/[.,$\s]/g, ' ').match(/^(\d+)\s*[=:]?\s*([\d ]+)$/);
    const unitPrice = match ? Number(match[2].replace(/\s/g, '')) : NaN;
    if (!match || !Number.isSafeInteger(unitPrice)) invalidLines.push(line);
    else tiers.push({ quantity: Number(match[1]), unitPrice });
  }
  return { tiers, invalidLines };
}
