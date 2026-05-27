/**
 * Sistema de Descuentos Progresivos
 * Paleta: Naranjo #FF8C00, Blanco #FFFFFF, Gris #2D3748
 * 
 * Estructura de descuentos:
 * - 1-5 meses: Sin descuento (100% de tarifa)
 * - 6-11 meses: 10% descuento
 * - 12+ meses: 20% descuento
 */

export interface PricingInfo {
  baseTariff: number;
  discountPercentage: number;
  discountedTariff: number;
  savings: number;
}

export function getDiscountPercentage(months: number): number {
  if (months >= 12) return 20;
  if (months >= 6) return 10;
  return 0;
}

export function calculatePricing(
  tariffMin: number,
  tariffMax: number,
  months: number
): PricingInfo {
  const baseTariff = (tariffMin + tariffMax) / 2;
  const discountPercentage = getDiscountPercentage(months);
  const discountedTariff = baseTariff * (1 - discountPercentage / 100);
  const savings = baseTariff - discountedTariff;

  return {
    baseTariff,
    discountPercentage,
    discountedTariff,
    savings,
  };
}

export function calculateTotalCost(
  tariffMin: number,
  tariffMax: number,
  months: number,
  quantity: number = 1
): number {
  const pricing = calculatePricing(tariffMin, tariffMax, months);
  return pricing.discountedTariff * months * quantity;
}

export function getDiscountLabel(months: number): string | null {
  const discount = getDiscountPercentage(months);
  if (discount === 0) return null;
  return `${discount}% descuento`;
}
