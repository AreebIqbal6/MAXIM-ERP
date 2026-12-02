import { GODAM_IDS, GodamId, Product, ProductCategory } from '../schemas/erpSchemas';

export function getTotalStock(product: Product): number {
  return GODAM_IDS.reduce((sum, g) => sum + (product.stockByGodam[g] || 0), 0);
}

export interface CategoryValuation {
  category: ProductCategory;
  amount: number;
  pct: number;
  units: number;
  color: string;
}

export interface GodamValuation {
  godam: GodamId;
  amount: number;
  units: number;
  skus: number;
}

const CATEGORY_COLORS: Record<ProductCategory, string> = {
  Radiator: '#0f2a4d',
  Tank: '#0d7a4e',
  'Hose Pipe': '#b45309',
  'Heat Exchanger': '#c62828',
  'Oil Cooler': '#1e4f8a',
  'Condenser Coil': '#6b7280',
};

/**
 * Computes total factory & godam inventory valuation ("Evaluation: overall kitna maal hai -> amount").
 */
export function getStockValuation(products: Product[]): {
  totalAmount: number;
  totalUnits: number;
  totalSkus: number;
  byCategory: CategoryValuation[];
  byGodam: GodamValuation[];
} {
  let totalAmount = 0;
  let totalUnits = 0;

  const catTotals: Record<ProductCategory, { amount: number; units: number }> = {
    Radiator: { amount: 0, units: 0 },
    Tank: { amount: 0, units: 0 },
    'Hose Pipe': { amount: 0, units: 0 },
    'Heat Exchanger': { amount: 0, units: 0 },
    'Oil Cooler': { amount: 0, units: 0 },
    'Condenser Coil': { amount: 0, units: 0 },
  };

  const godamTotals: Record<GodamId, { amount: number; units: number; skus: number }> = {
    G1: { amount: 0, units: 0, skus: 0 },
    G2: { amount: 0, units: 0, skus: 0 },
    G3: { amount: 0, units: 0, skus: 0 },
    G4: { amount: 0, units: 0, skus: 0 },
    G5: { amount: 0, units: 0, skus: 0 },
  };

  for (const p of products) {
    const qty = getTotalStock(p);
    const valMultiplier = p.unitMode === 'kg' ? p.kgPerPc : 1;
    const itemValue = Math.round(qty * valMultiplier * p.avgCost);

    totalUnits += qty;
    totalAmount += itemValue;
    catTotals[p.category].units += qty;
    catTotals[p.category].amount += itemValue;

    for (const g of GODAM_IDS) {
      const gQty = p.stockByGodam[g] || 0;
      if (gQty > 0) {
        godamTotals[g].units += gQty;
        godamTotals[g].amount += Math.round(gQty * valMultiplier * p.avgCost);
        godamTotals[g].skus += 1;
      }
    }
  }

  const byCategory: CategoryValuation[] = (Object.keys(catTotals) as ProductCategory[])
    .filter((category) => catTotals[category].units > 0 || catTotals[category].amount > 0)
    .map((category) => ({
      category,
      amount: catTotals[category].amount,
      units: catTotals[category].units,
      pct: totalAmount > 0 ? Math.round((catTotals[category].amount / totalAmount) * 100) : 0,
      color: CATEGORY_COLORS[category],
    }));

  const byGodam: GodamValuation[] = GODAM_IDS.map((godam) => ({
    godam,
    ...godamTotals[godam],
  }));

  return {
    totalAmount,
    totalUnits,
    totalSkus: products.length,
    byCategory,
    byGodam,
  };
}

export interface AlternateGodamStock {
  godam: GodamId;
  available: number;
}

export interface GodamAvailabilityCheck {
  canFulfillFromSelected: boolean;
  availableInSelected: number;
  shortfall: number;
  alternateGodams: AlternateGodamStock[];
  totalAcrossAllGodams: number;
}

/**
 * Strictly checks stock inside selectedGodam without silent automatic splitting.
 * Lists alternate Godams holding remaining inventory so the operator chooses explicitly.
 */
export function checkGodamStockAvailability(
  product: Product,
  selectedGodam: GodamId,
  requestedQty: number
): GodamAvailabilityCheck {
  const safeReq = Math.max(0, requestedQty);
  const availableInSelected = Math.max(0, product.stockByGodam[selectedGodam] || 0);
  const shortfall = Math.max(0, safeReq - availableInSelected);
  const alternateGodams: AlternateGodamStock[] = GODAM_IDS.filter(
    (g) => g !== selectedGodam && (product.stockByGodam[g] || 0) > 0
  )
    .map((g) => ({ godam: g, available: product.stockByGodam[g] || 0 }))
    .sort((a, b) => b.available - a.available);

  return {
    canFulfillFromSelected: availableInSelected >= safeReq,
    availableInSelected,
    shortfall,
    alternateGodams,
    totalAcrossAllGodams: getTotalStock(product),
  };
}

export interface FulfillmentSlice {
  godam: GodamId;
  qty: number;
}

export interface FulfillmentPlan {
  canFulfill: boolean;
  requiresFallback: boolean;
  shortfall: number;
  slices: FulfillmentSlice[];
}

/**
 * Allocates requested quantity starting from preferredGodam, then automatically
 * falls back across remaining Godams G1-G5 if preferredGodam is short.
 */
export function planGodamFulfillment(
  product: Product,
  preferredGodam: GodamId,
  requestedQty: number
): FulfillmentPlan {
  const safeReq = Math.max(0, requestedQty);
  if (safeReq === 0) {
    return { canFulfill: true, requiresFallback: false, shortfall: 0, slices: [] };
  }

  const order: GodamId[] = [preferredGodam, ...GODAM_IDS.filter((g) => g !== preferredGodam)];
  let remaining = safeReq;
  const slices: FulfillmentSlice[] = [];

  for (const g of order) {
    if (remaining <= 0) break;
    const avail = Math.max(0, product.stockByGodam[g] || 0);
    if (avail > 0) {
      const take = Math.min(avail, remaining);
      slices.push({ godam: g, qty: take });
      remaining -= take;
    }
  }

  return {
    canFulfill: remaining === 0,
    requiresFallback: slices.some((s) => s.godam !== preferredGodam),
    shortfall: remaining,
    slices,
  };
}

export interface ProductFilterCriteria {
  search?: string;
  brand?: string;
  category?: ProductCategory | 'All';
  size?: string;
  godam?: GodamId | 'All';
}

export function filterProducts(products: Product[], criteria: ProductFilterCriteria): Product[] {
  const q = (criteria.search ?? '').trim().toLowerCase();
  const brand = criteria.brand ?? 'All';
  const category = criteria.category ?? 'All';
  const size = criteria.size ?? 'All';
  const godam = criteria.godam ?? 'All';

  return products.filter((p) => {
    if (brand !== 'All' && p.brand !== brand) return false;
    if (category !== 'All' && p.category !== category) return false;
    if (size !== 'All' && p.size !== size) return false;
    if (godam !== 'All' && (p.stockByGodam[godam] || 0) <= 0) return false;
    if (q) {
      const hay = `${p.brand} ${p.name} ${p.size} ${p.rows ?? ''} ${p.sku} ${p.category}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
