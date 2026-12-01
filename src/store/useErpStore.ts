import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { zustandIdbStorage } from '../utils/idbStorage';
import {
  CreateInvoiceSchema,
  Customer,
  ExpenseEntrySchema,
  ExpenseRecord,
  GODAM_IDS,
  GodamId,
  Invoice,
  InvoiceLine,
  LedgerEntry,
  OpeningBalanceSchema,
  PaymentEntrySchema,
  Product,
  StockIntakeSchema,
  TransferStockSchema,
} from '../schemas/erpSchemas';
import {
  INITIAL_CUSTOMERS,
  INITIAL_EXPENSES,
  INITIAL_INVOICES,
  INITIAL_LEDGER_ENTRIES,
  INITIAL_PRODUCTS,
} from '../data/seedData';
import { computeLineAmounts, computeWeightedAverageCost } from '../engine/costing';
import { getTotalStock, planGodamFulfillment } from '../engine/inventory';

export type ActionResult =
  | { ok: true; message: string; invoice?: Invoice }
  | { ok: false; error: string };

interface ErpState {
  products: Product[];
  customers: Customer[];
  invoices: Invoice[];
  ledgerEntries: LedgerEntry[];
  expenses: ExpenseRecord[];
  openingCash: number;
  openingBank: number;
  openingPayable: number;
  startDate: string;

  addStockIntake: (input: {
    productId: string;
    godam: GodamId;
    qty: number;
    unitCost: number;
    date: string;
  }) => ActionResult;

  transferStock: (input: {
    productId: string;
    fromGodam: GodamId;
    toGodam: GodamId;
    qty: number;
  }) => ActionResult;

  createInvoice: (input: {
    customerId: string;
    paymentMethod: 'Cash' | 'Bank' | 'Credit';
    paidAmount: number;
    date: string;
    lines: {
      productId: string;
      godam: GodamId;
      unitMode: 'pc' | 'kg';
      qty: number;
      weightKg: number;
      sellRate: number;
    }[];
  }) => ActionResult;

  recordPayment: (input: {
    customerId: string;
    amount: number;
    method: 'Cash' | 'Bank';
    entryType: 'Payment' | 'Advance';
    date: string;
    note: string;
  }) => ActionResult;

  recordExpense: (input: {
    title: string;
    category: ExpenseRecord['category'];
    amount: number;
    method: 'Cash' | 'Bank';
    date: string;
  }) => ActionResult;

  updateOpeningBalances: (input: {
    openingCash: number;
    openingBank: number;
    openingPayable: number;
    startDate: string;
  }) => ActionResult;

  addCustomer: (name: string, city: string, openingReceivable: number) => ActionResult;
  resetDemoData: () => void;
}

export const useErpStore = create<ErpState>()(
  persist(
    (set, get) => ({
      products: INITIAL_PRODUCTS,
      customers: INITIAL_CUSTOMERS,
      invoices: INITIAL_INVOICES,
      ledgerEntries: INITIAL_LEDGER_ENTRIES,
      expenses: INITIAL_EXPENSES,
      openingCash: 185000,
      openingBank: 420000,
      openingPayable: 115000,
      startDate: '2026-11-01',

      addStockIntake: (raw) => {
        const parsed = StockIntakeSchema.safeParse(raw);
        if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid stock intake' };
        }
        const { productId, godam, qty, unitCost, date } = parsed.data;
        const products = get().products;
        const target = products.find((p) => p.id === productId);
        if (!target) return { ok: false, error: 'Product not found' };

        const currentTotalUnits =
          target.unitMode === 'kg' ? getTotalStock(target) * target.kgPerPc : getTotalStock(target);
        const incomingUnits = target.unitMode === 'kg' ? qty * target.kgPerPc : qty;
        const nextAvgCost = computeWeightedAverageCost(
          currentTotalUnits,
          target.avgCost,
          incomingUnits,
          unitCost
        );

        const updatedProducts = products.map((p) =>
          p.id === productId
            ? {
                ...p,
                avgCost: nextAvgCost,
                stockByGodam: {
                  ...p.stockByGodam,
                  [godam]: (p.stockByGodam[godam] || 0) + qty,
                },
                batches: [
                  { id: `b-${Date.now()}`, date, godam, qty, unitCost },
                  ...p.batches,
                ],
              }
            : p
        );

        set({ products: updatedProducts });
        return {
          ok: true,
          message: `Added ${qty} pcs to ${godam}. Weighted Avg Cost updated to Rs ${nextAvgCost.toLocaleString()}`,
        };
      },

      transferStock: (raw) => {
        const parsed = TransferStockSchema.safeParse(raw);
        if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid transfer' };
        }
        const { productId, fromGodam, toGodam, qty } = parsed.data;
        const products = get().products;
        const target = products.find((p) => p.id === productId);
        if (!target) return { ok: false, error: 'Product not found' };

        const available = target.stockByGodam[fromGodam] || 0;
        if (available < qty) {
          return {
            ok: false,
            error: `Insufficient stock in ${fromGodam}: ${available} available, ${qty} requested.`,
          };
        }

        set({
          products: products.map((p) =>
            p.id === productId
              ? {
                  ...p,
                  stockByGodam: {
                    ...p.stockByGodam,
                    [fromGodam]: available - qty,
                    [toGodam]: (p.stockByGodam[toGodam] || 0) + qty,
                  },
                }
              : p
          ),
        });
        return {
          ok: true,
          message: `Transferred ${qty} pcs of ${target.brand} ${target.name} (${fromGodam} → ${toGodam})`,
        };
      },

      createInvoice: (raw) => {
        const parsed = CreateInvoiceSchema.safeParse(raw);
        if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid invoice data' };
        }
        const { customerId, paymentMethod, paidAmount, date, lines } = parsed.data;
        const state = get();
        const customer = state.customers.find((c) => c.id === customerId);
        if (!customer) return { ok: false, error: 'Customer not found' };

        // Clone stock map to validate cumulative deductions across all lines atomically
        const workingStock = new Map<string, Record<GodamId, number>>();
        for (const p of state.products) {
          workingStock.set(p.id, { ...p.stockByGodam });
        }

        const builtLines: InvoiceLine[] = [];
        for (const line of lines) {
          const prod = state.products.find((p) => p.id === line.productId);
          if (!prod) return { ok: false, error: 'Selected product not found' };
          if (line.unitMode === 'kg' && line.weightKg <= 0) {
            return { ok: false, error: `Enter valid weight (kg) for ${prod.name}` };
          }

          const currentStock = workingStock.get(prod.id)!;
          const virtualProduct: Product = { ...prod, stockByGodam: currentStock };
          const plan = planGodamFulfillment(virtualProduct, line.godam, line.qty);
          if (!plan.canFulfill) {
            return {
              ok: false,
              error: `Insufficient stock for ${prod.brand} ${prod.name}: short by ${plan.shortfall} pcs across G1–G5.`,
            };
          }

          // Deduct across planned godams (supports single godam or auto-fallback split)
          for (const slice of plan.slices) {
            currentStock[slice.godam] = Math.max(0, (currentStock[slice.godam] || 0) - slice.qty);
            const ratio = slice.qty / line.qty;
            const sliceWeight = line.unitMode === 'kg' ? Number((line.weightKg * ratio).toFixed(2)) : 0;
            const amounts = computeLineAmounts({
              unitMode: line.unitMode,
              qty: slice.qty,
              weightKg: sliceWeight,
              sellRate: line.sellRate,
              avgCost: prod.avgCost,
            });
            builtLines.push({
              productId: prod.id,
              productName: prod.name,
              brand: prod.brand,
              size: prod.size,
              godam: slice.godam,
              unitMode: line.unitMode,
              qty: slice.qty,
              weightKg: sliceWeight,
              sellRate: line.sellRate,
              avgCostSnapshot: prod.avgCost,
              lineTotal: amounts.lineTotal,
              lineProfit: amounts.lineProfit,
            });
          }
        }

        const subtotal = builtLines.reduce((s, l) => s + l.lineTotal, 0);
        const totalProfit = builtLines.reduce((s, l) => s + l.lineProfit, 0);
        const effectivePaid =
          customer.isWalking || paymentMethod !== 'Credit'
            ? paymentMethod === 'Credit'
              ? 0
              : Math.min(subtotal, paidAmount > 0 ? paidAmount : subtotal)
            : Math.min(subtotal, paidAmount);

        if (customer.isWalking && effectivePaid < subtotal) {
          return {
            ok: false,
            error: 'Walking Customer bills require full Cash or Bank payment.',
          };
        }

        const invoiceId = `INV-${1045 + state.invoices.length}`;
        const newInvoice: Invoice = {
          id: invoiceId,
          date,
          customerId: customer.id,
          customerName: customer.name,
          isWalking: customer.isWalking,
          paymentMethod,
          paidAmount: effectivePaid,
          subtotal,
          totalProfit,
          lines: builtLines,
        };

        const newLedgerEntries: LedgerEntry[] = [
          {
            id: `lg-${Date.now()}-b`,
            date,
            partyId: customer.id,
            partyName: customer.name,
            partyType: customer.isWalking ? 'Walking' : 'Customer',
            entryType: 'Bill',
            method: customer.isWalking ? (paymentMethod === 'Bank' ? 'Bank' : 'Cash') : 'Ledger',
            debit: subtotal,
            credit: 0,
            note: `${invoiceId} · ${builtLines.map((l) => `${l.brand} (${l.godam})`).join(', ')}`,
          },
        ];

        if (effectivePaid > 0) {
          newLedgerEntries.push({
            id: `lg-${Date.now()}-p`,
            date,
            partyId: customer.id,
            partyName: customer.name,
            partyType: customer.isWalking ? 'Walking' : 'Customer',
            entryType: 'Payment',
            method: paymentMethod === 'Bank' ? 'Bank' : 'Cash',
            debit: 0,
            credit: effectivePaid,
            note: `${invoiceId} · Immediate receipt`,
          });
        }

        set({
          products: state.products.map((p) => ({
            ...p,
            stockByGodam: workingStock.get(p.id) ?? p.stockByGodam,
          })),
          invoices: [newInvoice, ...state.invoices],
          ledgerEntries: [...newLedgerEntries, ...state.ledgerEntries],
        });

        return {
          ok: true,
          message: `Created ${invoiceId} for ${customer.name} (Rs ${subtotal.toLocaleString()} · Profit Rs ${totalProfit.toLocaleString()})`,
          invoice: newInvoice,
        };
      },

      recordPayment: (raw) => {
        const parsed = PaymentEntrySchema.safeParse(raw);
        if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid payment' };
        }
        const { customerId, amount, method, entryType, date, note } = parsed.data;
        const customer = get().customers.find((c) => c.id === customerId);
        if (!customer) return { ok: false, error: 'Customer not found' };

        const entry: LedgerEntry = {
          id: `lg-${Date.now()}`,
          date,
          partyId: customer.id,
          partyName: customer.name,
          partyType: customer.isWalking ? 'Walking' : 'Customer',
          entryType,
          method,
          debit: 0,
          credit: amount,
          note: note || `${entryType} via ${method}`,
        };

        set((s) => ({ ledgerEntries: [entry, ...s.ledgerEntries] }));
        return {
          ok: true,
          message: `Recorded ${entryType} of Rs ${amount.toLocaleString()} from ${customer.name}`,
        };
      },

      recordExpense: (raw) => {
        const parsed = ExpenseEntrySchema.safeParse(raw);
        if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid expense' };
        }
        const exp: ExpenseRecord = {
          id: `ex-${Date.now()}`,
          ...parsed.data,
        };
        set((s) => ({ expenses: [exp, ...s.expenses] }));
        return {
          ok: true,
          message: `Logged expense "${exp.title}" (Rs ${exp.amount.toLocaleString()})`,
        };
      },

      updateOpeningBalances: (raw) => {
        const parsed = OpeningBalanceSchema.safeParse(raw);
        if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid opening balances' };
        }
        set(parsed.data);
        return { ok: true, message: 'Opening Cash, Bank & Payable balances updated.' };
      },

      addCustomer: (name, city, openingReceivable) => {
        const cleanName = name.trim();
        const cleanCity = city.trim() || 'Local';
        if (cleanName.length < 2) {
          return { ok: false, error: 'Customer name must be at least 2 characters.' };
        }
        const safeOpening = Math.max(0, Number.isFinite(openingReceivable) ? openingReceivable : 0);
        const newCust: Customer = {
          id: `c-${Date.now()}`,
          name: cleanName,
          city: cleanCity,
          isWalking: false,
          openingReceivable: safeOpening,
        };
        set((s) => ({ customers: [...s.customers, newCust] }));
        return { ok: true, message: `Added ledger customer ${cleanName}` };
      },

      resetDemoData: () => {
        set({
          products: INITIAL_PRODUCTS,
          customers: INITIAL_CUSTOMERS,
          invoices: INITIAL_INVOICES,
          ledgerEntries: INITIAL_LEDGER_ENTRIES,
          expenses: INITIAL_EXPENSES,
          openingCash: 185000,
          openingBank: 420000,
          openingPayable: 115000,
          startDate: '2026-11-01',
        });
      },
    }),
    {
      name: 'cadra_radiator_erp_v1',
      version: 1,
      storage: createJSONStorage(() => zustandIdbStorage),
    }
  )
);

export { GODAM_IDS };
