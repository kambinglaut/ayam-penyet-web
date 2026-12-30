import type {
  BookkeepingEntry,
  CartItem,
  DataClassification,
  Ingredient,
  MenuItem,
  OrderItem,
  RecipeEntry,
  Reservation,
} from '../types';

export function formatIDR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatDateShort(isoDate: string): string {
  if (!isoDate) return '—';
  const parsed = new Date(isoDate.length === 10 ? `${isoDate}T00:00:00` : isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export interface CalculatedOrderTotals {
  items: OrderItem[];
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
}

/**
 * Recomputes order line totals exclusively from the authoritative menu catalog.
 * Client-supplied unit prices are never accepted.
 */
export function calculateOrderTotals(
  cartItems: CartItem[],
  menuCatalog: MenuItem[],
  taxRate = 0.1,
  orderId = 'draft',
): CalculatedOrderTotals {
  const byId = new Map(menuCatalog.map((item) => [item.id, item]));
  const items: OrderItem[] = [];
  let subtotal = 0;

  for (const cartItem of cartItems) {
    if (!Number.isFinite(cartItem.quantity) || cartItem.quantity <= 0) continue;
    const qty = Math.min(Math.floor(cartItem.quantity), 99);
    const catalogItem = byId.get(cartItem.menuItemId);
    if (!catalogItem || !catalogItem.available) {
      throw new Error(`Menu item "${cartItem.menuItemId}" is unavailable.`);
    }
    const lineTotal = catalogItem.price * qty;
    subtotal += lineTotal;
    items.push({
      id: `${orderId}_${catalogItem.id}`,
      orderId,
      menuItemId: catalogItem.id,
      name: catalogItem.name,
      unitPrice: catalogItem.price,
      quantity: qty,
      lineTotal,
    });
  }

  if (items.length === 0) {
    throw new Error('Order must contain at least one available menu item.');
  }

  const taxAmount = Math.round(subtotal * Math.max(0, taxRate));
  return {
    items,
    subtotal,
    taxAmount,
    totalAmount: subtotal + taxAmount,
  };
}

export function generateOrderNumber(sequence: number, date = new Date()): string {
  const y = date.getFullYear().toString().slice(-2);
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `AP88-${y}${m}${d}-${String(sequence).padStart(4, '0')}`;
}

export function generateReservationCode(sequence: number): string {
  return `RSV-${String(sequence).padStart(4, '0')}`;
}

export function hasReservationConflict(
  reservations: Reservation[],
  tableId: string,
  date: string,
  timeSlot: string,
  excludeReservationId?: string,
): boolean {
  const activeStatuses = new Set(['PENDING', 'CONFIRMED', 'SEATED']);
  return reservations.some(
    (r) =>
      r.id !== excludeReservationId &&
      r.tableId === tableId &&
      r.date === date &&
      r.timeSlot === timeSlot &&
      activeStatuses.has(r.status),
  );
}

export interface RecipeDeductionResult {
  deductions: Array<{
    ingredientId: string;
    ingredientName: string;
    unit: string;
    currentQty: number;
    requiredQty: number;
    projectedQty: number;
    wouldBeNegative: boolean;
  }>;
  hasNegativeStock: boolean;
}

export function computeRecipeDeductions(
  orderItems: Pick<OrderItem, 'menuItemId' | 'quantity'>[],
  recipes: RecipeEntry[],
  ingredients: Ingredient[],
): RecipeDeductionResult {
  const ingredientMap = new Map(ingredients.map((i) => [i.id, i]));
  const needed = new Map<string, number>();

  for (const item of orderItems) {
    const matchedRecipes = recipes.filter((r) => r.menuItemId === item.menuItemId);
    for (const r of matchedRecipes) {
      const prev = needed.get(r.ingredientId) ?? 0;
      needed.set(r.ingredientId, Number((prev + r.quantityRequired * item.quantity).toFixed(3)));
    }
  }

  const deductions = Array.from(needed.entries()).map(([ingredientId, requiredQty]) => {
    const ing = ingredientMap.get(ingredientId);
    const currentQty = ing?.quantity ?? 0;
    const projectedQty = Number((currentQty - requiredQty).toFixed(3));
    return {
      ingredientId,
      ingredientName: ing?.name ?? ingredientId,
      unit: ing?.unit ?? 'unit',
      currentQty,
      requiredQty,
      projectedQty,
      wouldBeNegative: projectedQty < 0,
    };
  });

  return {
    deductions,
    hasNegativeStock: deductions.some((d) => d.wouldBeNegative),
  };
}

export interface InventoryAlerts {
  lowStock: Ingredient[];
  expiringSoon: Array<Ingredient & { daysUntilExpiry: number }>;
  expired: Array<Ingredient & { daysUntilExpiry: number }>;
}

export function computeInventoryAlerts(
  ingredients: Ingredient[],
  referenceDate = new Date(),
  warningDays = 7,
): InventoryAlerts {
  const lowStock = ingredients.filter((i) => i.quantity <= i.minThreshold);
  const expiringSoon: Array<Ingredient & { daysUntilExpiry: number }> = [];
  const expired: Array<Ingredient & { daysUntilExpiry: number }> = [];

  const startOfToday = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  ).getTime();

  for (const ing of ingredients) {
    if (!ing.expiryDate) continue;
    const exp = new Date(`${ing.expiryDate}T00:00:00`).getTime();
    if (Number.isNaN(exp)) continue;
    const daysUntilExpiry = Math.round((exp - startOfToday) / (1000 * 60 * 60 * 24));
    if (daysUntilExpiry < 0) {
      expired.push({ ...ing, daysUntilExpiry });
    } else if (daysUntilExpiry <= warningDays) {
      expiringSoon.push({ ...ing, daysUntilExpiry });
    }
  }

  return {
    lowStock,
    expiringSoon: expiringSoon.sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry),
    expired: expired.sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry),
  };
}

export interface FinancialSummary {
  revenue: number;
  verifiedRevenue: number;
  cogsPurchases: number;
  wasteLosses: number;
  operatingExpenses: number;
  grossProfit: number;
  netOperatingProfit: number;
  byDataClass: Record<DataClassification, number>;
  entryCount: number;
  hasIncompleteOrEstimated: boolean;
}

/**
 * Computes Gross Profit and Net Operating Profit from traceable ledger entries.
 * Never derives net profit from revenue alone.
 */
export function calculateFinancialSummary(entries: BookkeepingEntry[]): FinancialSummary {
  let revenue = 0;
  let verifiedRevenue = 0;
  let cogsPurchases = 0;
  let wasteLosses = 0;
  let operatingExpenses = 0;
  const byDataClass: Record<DataClassification, number> = {
    VERIFIED: 0,
    ESTIMATED: 0,
    INCOMPLETE: 0,
  };

  for (const entry of entries) {
    const amt = Number.isFinite(entry.amount) ? entry.amount : 0;
    byDataClass[entry.dataClass] += amt;

    if (entry.entryType === 'REVENUE') {
      revenue += amt;
      if (entry.dataClass === 'VERIFIED') verifiedRevenue += amt;
    } else if (entry.entryType === 'COGS_PURCHASE') {
      cogsPurchases += amt;
    } else if (entry.entryType === 'WASTE_LOSS') {
      wasteLosses += amt;
    } else if (entry.entryType === 'OPERATING_EXPENSE') {
      operatingExpenses += amt;
    }
  }

  const grossProfit = revenue - cogsPurchases - wasteLosses;
  const netOperatingProfit = grossProfit - operatingExpenses;

  return {
    revenue,
    verifiedRevenue,
    cogsPurchases,
    wasteLosses,
    operatingExpenses,
    grossProfit,
    netOperatingProfit,
    byDataClass,
    entryCount: entries.length,
    hasIncompleteOrEstimated: byDataClass.ESTIMATED > 0 || byDataClass.INCOMPLETE > 0,
  };
}

export function appendBookkeepingIdempotent(
  existing: BookkeepingEntry[],
  candidate: BookkeepingEntry,
): { entries: BookkeepingEntry[]; added: boolean } {
  if (existing.some((e) => e.dedupeKey === candidate.dedupeKey)) {
    return { entries: existing, added: false };
  }
  return { entries: [candidate, ...existing], added: true };
}

export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const trimmed = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${trimmed.replace(/"/g, '""')}"`;
}

export function buildBookkeepingCsv(entries: BookkeepingEntry[]): string {
  const headers = [
    'Date',
    'Entry Type',
    'Category',
    'Description',
    'Source Type',
    'Source ID',
    'Data Class',
    'Amount (IDR)',
    'Dedupe Key',
  ];
  const rows = entries.map((e) =>
    [
      e.date,
      e.entryType,
      e.category,
      e.description,
      e.sourceType,
      e.sourceId,
      e.dataClass,
      e.amount,
      e.dedupeKey,
    ]
      .map(sanitizeCsvCell)
      .join(','),
  );
  return [headers.map(sanitizeCsvCell).join(','), ...rows].join('\n');
}
