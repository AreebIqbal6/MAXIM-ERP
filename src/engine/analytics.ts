import {
  Customer,
  ExpenseRecord,
  Invoice,
  LedgerEntry,
  Product,
} from '../schemas/erpSchemas';
import { getStockValuation } from './inventory';
import { computeCustomerBalance } from './ledger';

export interface CustomerProfitRow {
  customerId: string;
  customerName: string;
  invoiceCount: number;
  revenue: number;
  profit: number;
  marginPct: number;
}

/**
 * Customer-wise profit analysis ("iss customer se monthly kitna kamaya").
 */
export function computeCustomerProfitAnalysis(
  invoices: Invoice[],
  monthPrefix?: string
): CustomerProfitRow[] {
  const map = new Map<string, CustomerProfitRow>();

  for (const inv of invoices) {
    if (monthPrefix && !inv.date.startsWith(monthPrefix)) continue;
    const existing = map.get(inv.customerId) ?? {
      customerId: inv.customerId,
      customerName: inv.customerName,
      invoiceCount: 0,
      revenue: 0,
      profit: 0,
      marginPct: 0,
    };
    existing.invoiceCount += 1;
    existing.revenue += inv.subtotal;
    existing.profit += inv.totalProfit;
    existing.marginPct =
      existing.revenue > 0 ? Number(((existing.profit / existing.revenue) * 100).toFixed(1)) : 0;
    map.set(inv.customerId, existing);
  }

  return [...map.values()].sort((a, b) => b.profit - a.profit);
}

export interface ProductForecastRow {
  productId: string;
  label: string;
  brand: string;
  category: string;
  unitsSold: number;
  revenue: number;
  profit: number;
}

/**
 * Product sales velocity & hot product forecasting over daily / monthly / custom date windows.
 */
export function computeProductForecasting(
  invoices: Invoice[],
  products: Product[],
  options: { startDate?: string; endDate?: string }
): ProductForecastRow[] {
  const { startDate, endDate } = options;
  const prodMap = new Map(products.map((p) => [p.id, p]));
  const map = new Map<string, ProductForecastRow>();

  for (const inv of invoices) {
    if (startDate && inv.date < startDate) continue;
    if (endDate && inv.date > endDate) continue;

    for (const line of inv.lines) {
      const p = prodMap.get(line.productId);
      const row = map.get(line.productId) ?? {
        productId: line.productId,
        label: `${line.brand} ${line.productName}`,
        brand: line.brand,
        category: p?.category ?? 'Radiator',
        unitsSold: 0,
        revenue: 0,
        profit: 0,
      };
      row.unitsSold += line.qty;
      row.revenue += line.lineTotal;
      row.profit += line.lineProfit;
      map.set(line.productId, row);
    }
  }

  return [...map.values()].sort((a, b) => b.unitsSold - a.unitsSold || b.revenue - a.revenue);
}

export interface MonthlySummaryReport {
  revenue: number;
  grossProfit: number;
  expenses: number;
  netProfit: number;
  stockEvaluation: number;
  totalReceivables: number;
  totalPayables: number;
  hotProducts: ProductForecastRow[];
}

export function computeMonthlySummary(params: {
  invoices: Invoice[];
  products: Product[];
  customers: Customer[];
  ledgerEntries: LedgerEntry[];
  expenses: ExpenseRecord[];
  openingPayable: number;
  monthPrefix?: string;
}): MonthlySummaryReport {
  const {
    invoices,
    products,
    customers,
    ledgerEntries,
    expenses,
    openingPayable,
    monthPrefix,
  } = params;

  const filteredInvoices = monthPrefix
    ? invoices.filter((i) => i.date.startsWith(monthPrefix))
    : invoices;
  const filteredExpenses = monthPrefix
    ? expenses.filter((e) => e.date.startsWith(monthPrefix))
    : expenses;

  const revenue = filteredInvoices.reduce((s, i) => s + i.subtotal, 0);
  const grossProfit = filteredInvoices.reduce((s, i) => s + i.totalProfit, 0);
  const totalExpenses = filteredExpenses.reduce((s, e) => s + e.amount, 0);

  const valuation = getStockValuation(products);
  const totalReceivables = customers.reduce(
    (s, c) => s + computeCustomerBalance(c, ledgerEntries).netReceivable,
    0
  );

  const supplierPayables = ledgerEntries
    .filter((e) => e.partyType === 'Supplier')
    .reduce((s, e) => s + e.credit - e.debit, openingPayable);

  const hotProducts = computeProductForecasting(filteredInvoices, products, {});

  return {
    revenue,
    grossProfit,
    expenses: totalExpenses,
    netProfit: grossProfit - totalExpenses,
    stockEvaluation: valuation.totalAmount,
    totalReceivables,
    totalPayables: Math.max(0, supplierPayables),
    hotProducts,
  };
}
