import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { zustandIdbStorage } from '../utils/idbStorage';
import {
  ApprovalItem,
  CreateApprovalSchema,
  CreateInvoiceSchema,
  CreateProductSchema,
  CreateScheduleEventSchema,
  Customer,
  ExpenseEntrySchema,
  ExpenseRecord,
  GODAM_IDS,
  GodamId,
  InboundOrder,
  Invoice,
  InvoiceLine,
  LedgerEntry,
  OpeningBalanceSchema,
  OperatorRole,
  PaymentEntrySchema,
  Product,
  ScheduleEvent,
  ShiftClosing,
  ShiftClosingSchema,
  StockIntakeSchema,
  SupplierPayable,
  SupplierPaymentSchema,
  TransferStockSchema,
} from '../schemas/erpSchemas';
import {
  INITIAL_APPROVALS,
  INITIAL_CUSTOMERS,
  INITIAL_EXPENSES,
  INITIAL_INBOUND_ORDERS,
  INITIAL_INVOICES,
  INITIAL_LEDGER_ENTRIES,
  INITIAL_PRODUCTS,
  INITIAL_SCHEDULE_EVENTS,
  INITIAL_SHIFTS,
  INITIAL_SUPPLIERS,
} from '../data/seedData';
import { computeLineAmounts, computeWeightedAverageCost } from '../engine/costing';
import { getStockValuation, getTotalStock, planGodamFulfillment } from '../engine/inventory';
import { computeCashDrawerSummary } from '../engine/ledger';
import { enqueueSyncMutation, flushSyncQueue, getPendingSyncQueue } from '../utils/safeSync';
import { FullErpBackupPayload, recordRollingSnapshot } from '../utils/autoBackup';

export type ActionResult =
  | { ok: true; message: string; invoice?: Invoice }
  | { ok: false; error: string };

interface ErpState {
  products: Product[];
  customers: Customer[];
  suppliers: SupplierPayable[];
  inboundOrders: InboundOrder[];
  shifts: ShiftClosing[];
  invoices: Invoice[];
  ledgerEntries: LedgerEntry[];
  expenses: ExpenseRecord[];
  approvals: ApprovalItem[];
  scheduleEvents: ScheduleEvent[];
  openingCash: number;
  openingBank: number;
  openingPayable: number;
  startDate: string;
  operatorRole: OperatorRole;
  pendingSyncCount: number;
  lastBackupAt: string | null;

  setOperatorRole: (role: OperatorRole) => void;
  refreshSyncCount: () => Promise<void>;
  runSyncFlush: () => Promise<{ flushed: number; remaining: number; status: string }>;

  addProduct: (input: {
    sku: string;
    brand: string;
    name: string;
    category: Product['category'];
    size: string;
    rows?: string;
    unitMode: Product['unitMode'];
    avgCost: number;
    sellPrice: number;
    kgPerPc: number;
    reorderPoint: number;
    initialGodam: GodamId;
    initialQty: number;
  }) => ActionResult;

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

  receiveInboundOrder: (inboundId: string) => ActionResult;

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

  recordSupplierPayment: (input: {
    supplierId: string;
    amount: number;
    method: 'Cash' | 'Bank';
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

  recordShiftClosing: (input: {
    operatorName: string;
    countedCash: number;
    date: string;
    note: string;
  }) => ActionResult;

  updateOpeningBalances: (input: {
    openingCash: number;
    openingBank: number;
    openingPayable: number;
    startDate: string;
  }) => ActionResult;

  addCustomer: (name: string, city: string, openingReceivable: number, phone?: string) => ActionResult;
  createApprovalRequest: (input: {
    type: ApprovalItem['type'];
    title: string;
    numericAmount: number;
    amountLabel: string;
    targetPartyOrGodam: string;
    reason: string;
    requestedBy: string;
    requesterRole: string;
    productId?: string;
    godam?: GodamId;
    toGodam?: GodamId;
    qty?: number;
    expenseCategory?: ExpenseRecord['category'];
  }) => ActionResult;
  decideApproval: (id: string, decision: 'approved' | 'rejected') => ActionResult;
  undoApprovalDecision: (id: string) => ActionResult;
  addScheduleEvent: (input: {
    date: string;
    title: string;
    category: ScheduleEvent['category'];
    partyOrGodam: string;
    amount: number;
  }) => ActionResult;
  toggleScheduleEventDone: (id: string) => void;
  bumpCalendarReminder: (id: string) => void;
  restoreFromBackup: (payload: FullErpBackupPayload) => ActionResult;
  resetDemoData: () => void;
}

export const useErpStore = create<ErpState>()(
  persist(
    (set, get) => ({
      products: INITIAL_PRODUCTS,
      customers: INITIAL_CUSTOMERS,
      suppliers: INITIAL_SUPPLIERS,
      inboundOrders: INITIAL_INBOUND_ORDERS,
      shifts: INITIAL_SHIFTS,
      invoices: INITIAL_INVOICES,
      ledgerEntries: INITIAL_LEDGER_ENTRIES,
      expenses: INITIAL_EXPENSES,
      approvals: INITIAL_APPROVALS,
      scheduleEvents: INITIAL_SCHEDULE_EVENTS,
      openingCash: 185000,
      openingBank: 420000,
      openingPayable: 115000,
      startDate: '2026-11-01',
      operatorRole: 'owner',
      pendingSyncCount: 0,
      lastBackupAt: null,

      setOperatorRole: (role) => set({ operatorRole: role }),

      refreshSyncCount: async () => {
        const q = await getPendingSyncQueue();
        set({ pendingSyncCount: q.length });
      },

      runSyncFlush: async () => {
        const res = await flushSyncQueue();
        set({ pendingSyncCount: res.remaining });
        return res;
      },

      addProduct: (raw) => {
        const parsed = CreateProductSchema.safeParse(raw);
        if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid product details' };
        }
        const d = parsed.data;
        if (get().products.some((p) => p.sku.toLowerCase() === d.sku.toLowerCase())) {
          return { ok: false, error: `SKU ${d.sku} already exists` };
        }
        const stockByGodam: Record<GodamId, number> = { G1: 0, G2: 0, G3: 0, G4: 0, G5: 0 };
        stockByGodam[d.initialGodam] = d.initialQty;
        const newProd: Product = {
          id: `p-${Date.now()}`,
          sku: d.sku.toUpperCase(),
          brand: d.brand,
          name: d.name,
          category: d.category,
          size: d.size,
          rows: d.rows || undefined,
          unitMode: d.unitMode,
          avgCost: d.avgCost,
          sellPrice: d.sellPrice,
          kgPerPc: d.kgPerPc,
          reorderPoint: d.reorderPoint,
          stockByGodam,
          batches:
            d.initialQty > 0
              ? [
                  {
                    id: `b-${Date.now()}`,
                    date: new Date().toISOString().slice(0, 10),
                    godam: d.initialGodam,
                    qty: d.initialQty,
                    unitCost: d.avgCost,
                  },
                ]
              : [],
        };
        set((s) => ({ products: [newProd, ...s.products] }));
        return { ok: true, message: `Added ${newProd.brand} ${newProd.name} (${newProd.sku})` };
      },

      addStockIntake: (raw) => {
        const parsed = StockIntakeSchema.safeParse(raw);
        if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid stock intake' };
        }
        const { productId, godam, qty, unitCost, date } = parsed.data;
        const products = get().products;
        const target = products.find((p) => p.id === productId);
        if (!target) return { ok: false, error: 'Product not found' };

        const existingQty = getTotalStock(target);
        const newAvg = computeWeightedAverageCost(existingQty, target.avgCost, qty, unitCost);

        set({
          products: products.map((p) =>
            p.id === productId
              ? {
                  ...p,
                  avgCost: newAvg,
                  stockByGodam: {
                    ...p.stockByGodam,
                    [godam]: (p.stockByGodam[godam] || 0) + qty,
                  },
                  batches: [
                    ...p.batches,
                    { id: `b-${Date.now()}`, date, godam, qty, unitCost },
                  ],
                }
              : p
          ),
        });

        void enqueueSyncMutation(
          'STOCK_INTAKE',
          `${target.sku} +${qty} into ${godam} @ Rs ${unitCost.toLocaleString()}`,
          { p_product_id: productId, p_godam: godam, p_qty: qty, p_unit_cost: unitCost, p_batch_date: date }
        ).then((count) => set({ pendingSyncCount: count }));

        return {
          ok: true,
          message: `Added ${qty} pcs to ${godam}. New weighted avg cost: Rs ${newAvg.toLocaleString()}`,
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

        void enqueueSyncMutation(
          'TRANSFER_GODAM',
          `${target.sku}: ${qty} pcs (${fromGodam} → ${toGodam})`,
          { p_product_id: productId, p_from_godam: fromGodam, p_to_godam: toGodam, p_qty: qty }
        ).then((count) => set({ pendingSyncCount: count }));

        return {
          ok: true,
          message: `Transferred ${qty} pcs of ${target.brand} ${target.name} (${fromGodam} → ${toGodam})`,
        };
      },

      receiveInboundOrder: (inboundId) => {
        const order = get().inboundOrders.find((o) => o.id === inboundId);
        if (!order || order.status === 'Received') {
          return { ok: false, error: 'Inbound shipment already received or missing' };
        }
        const intakeRes = get().addStockIntake({
          productId: order.productId,
          godam: order.targetGodam,
          qty: order.qty,
          unitCost: order.unitCost,
          date: order.etaDate,
        });
        if (!intakeRes.ok) return intakeRes;

        set((s) => ({
          inboundOrders: s.inboundOrders.map((o) =>
            o.id === inboundId ? { ...o, status: 'Received' } : o
          ),
        }));
        return {
          ok: true,
          message: `Received ${order.id}: +${order.qty} into ${order.targetGodam}`,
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

        void enqueueSyncMutation(
          'INVOICE',
          `${invoiceId} · ${customer.name} · Rs ${subtotal.toLocaleString()}`,
          { invoiceId, subtotal }
        ).then((count) => set({ pendingSyncCount: count }));

        const updatedState = get();
        void recordRollingSnapshot({
          reason: `Invoice ${invoiceId}`,
          invoiceCount: updatedState.invoices.length,
          ledgerCount: updatedState.ledgerEntries.length,
          productCount: updatedState.products.length,
          totalValuation: getStockValuation(updatedState.products).totalAmount,
          latestInvoice: newInvoice,
        }).then((snap) => set({ lastBackupAt: snap.createdAt }));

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
        void enqueueSyncMutation(
          'PAYMENT',
          `${customer.name} ${entryType} Rs ${amount.toLocaleString()}`,
          { customerId, amount, method }
        ).then((count) => set({ pendingSyncCount: count }));

        return {
          ok: true,
          message: `Recorded ${entryType} of Rs ${amount.toLocaleString()} from ${customer.name}`,
        };
      },

      recordSupplierPayment: (raw) => {
        const parsed = SupplierPaymentSchema.safeParse(raw);
        if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid supplier payment' };
        }
        const { supplierId, amount, method, date, note } = parsed.data;
        const supplier = get().suppliers.find((sup) => sup.id === supplierId);
        if (!supplier) return { ok: false, error: 'Supplier not found' };

        const entry: LedgerEntry = {
          id: `lg-${Date.now()}-sup`,
          date,
          partyId: supplier.id,
          partyName: supplier.vendorName,
          partyType: 'Supplier',
          entryType: 'Payable',
          method,
          debit: 0,
          credit: amount,
          note: note || `Vendor settlement via ${method}`,
        };

        set((s) => ({
          suppliers: s.suppliers.map((sup) =>
            sup.id === supplierId ? { ...sup, totalPaid: sup.totalPaid + amount } : sup
          ),
          ledgerEntries: [entry, ...s.ledgerEntries],
        }));
        return {
          ok: true,
          message: `Paid Rs ${amount.toLocaleString()} to ${supplier.vendorName} (${method})`,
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
        void enqueueSyncMutation('EXPENSE', `${exp.title} · Rs ${exp.amount.toLocaleString()}`, {
          title: exp.title,
          amount: exp.amount,
        }).then((count) => set({ pendingSyncCount: count }));

        return {
          ok: true,
          message: `Logged expense "${exp.title}" (Rs ${exp.amount.toLocaleString()})`,
        };
      },

      recordShiftClosing: (raw) => {
        const parsed = ShiftClosingSchema.safeParse(raw);
        if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid shift close entry' };
        }
        const s = get();
        const drawer = computeCashDrawerSummary(
          s.openingCash,
          s.openingBank,
          s.ledgerEntries,
          s.expenses
        );
        const variance = parsed.data.countedCash - drawer.cashInDrawer;
        const closing: ShiftClosing = {
          id: `SHF-${901 + s.shifts.length}`,
          date: parsed.data.date,
          operatorName: parsed.data.operatorName,
          expectedCash: drawer.cashInDrawer,
          countedCash: parsed.data.countedCash,
          variance,
          bankTotal: drawer.bankBalance,
          note: parsed.data.note || (variance === 0 ? 'Balanced drawer close' : 'Drawer variance logged'),
        };
        set({ shifts: [closing, ...s.shifts] });
        return {
          ok: true,
          message: `Shift ${closing.id} closed (Variance: Rs ${variance.toLocaleString()})`,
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

      addCustomer: (name, city, openingReceivable, phone) => {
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
          phone: phone?.trim() || undefined,
          isWalking: false,
          openingReceivable: safeOpening,
        };
        set((s) => ({ customers: [...s.customers, newCust] }));
        return { ok: true, message: `Added ledger customer ${cleanName}` };
      },

      createApprovalRequest: (raw) => {
        const parsed = CreateApprovalSchema.safeParse(raw);
        if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid approval request' };
        }
        const d = parsed.data;
        const prefixMap: Record<ApprovalItem['type'], string> = {
          Discount: 'DSC',
          Expense: 'EXP',
          'Write-off': 'WRF',
          Transfer: 'TRF',
        };
        const count = get().approvals.length + 1;
        const item: ApprovalItem = {
          id: `apr-${Date.now()}`,
          refCode: `${prefixMap[d.type]}-${210 + count}`,
          type: d.type,
          title: d.title,
          numericAmount: d.numericAmount,
          amountLabel: d.amountLabel,
          targetPartyOrGodam: d.targetPartyOrGodam,
          reason: d.reason,
          requestedBy: d.requestedBy,
          requesterRole: d.requesterRole,
          requestedAtLabel: 'Just now',
          createdDate: new Date().toISOString().slice(0, 10),
          status: 'pending',
          productId: d.productId,
          godam: d.godam,
          toGodam: d.toGodam,
          qty: d.qty,
          expenseCategory: d.expenseCategory,
        };
        set((s) => ({ approvals: [item, ...s.approvals] }));
        return { ok: true, message: `Queued ${item.refCode} for owner sign-off` };
      },

      decideApproval: (id, decision) => {
        const s = get();
        const item = s.approvals.find((a) => a.id === id);
        if (!item) return { ok: false, error: 'Approval item not found' };
        if (item.status !== 'pending') {
          return { ok: false, error: `${item.refCode} has already been ${item.status}` };
        }

        const today = new Date().toISOString().slice(0, 10);
        let nextProducts = s.products;
        let nextExpenses = s.expenses;
        let nextLedger = s.ledgerEntries;

        if (decision === 'approved') {
          if (item.type === 'Expense') {
            const exp: ExpenseRecord = {
              id: `apr-exp-${item.id}`,
              date: today,
              title: item.title,
              category: item.expenseCategory ?? 'Freight & Cartage',
              amount: item.numericAmount,
              method: 'Cash',
            };
            nextExpenses = [exp, ...s.expenses.filter((e) => e.id !== exp.id)];
          } else if (item.type === 'Transfer' && item.productId && item.godam && item.toGodam && item.qty) {
            const p = s.products.find((pr) => pr.id === item.productId);
            const avail = p?.stockByGodam[item.godam] ?? 0;
            if (!p || avail < item.qty) {
              return {
                ok: false,
                error: `Cannot approve ${item.refCode}: ${item.godam} only has ${avail} pcs available.`,
              };
            }
            nextProducts = s.products.map((pr) =>
              pr.id === item.productId
                ? {
                    ...pr,
                    stockByGodam: {
                      ...pr.stockByGodam,
                      [item.godam!]: avail - item.qty!,
                      [item.toGodam!]: (pr.stockByGodam[item.toGodam!] || 0) + item.qty!,
                    },
                  }
                : pr
            );
          } else if (item.type === 'Write-off' && item.productId && item.godam && item.qty) {
            const p = s.products.find((pr) => pr.id === item.productId);
            const avail = p?.stockByGodam[item.godam] ?? 0;
            if (!p || avail < item.qty) {
              return {
                ok: false,
                error: `Cannot write off ${item.qty} pcs from ${item.godam}: only ${avail} pcs on hand.`,
              };
            }
            nextProducts = s.products.map((pr) =>
              pr.id === item.productId
                ? {
                    ...pr,
                    stockByGodam: {
                      ...pr.stockByGodam,
                      [item.godam!]: avail - item.qty!,
                    },
                  }
                : pr
            );
          } else if (item.type === 'Discount') {
            const cust = s.customers.find(
              (c) => c.name.toLowerCase() === item.targetPartyOrGodam.toLowerCase()
            );
            if (cust && item.numericAmount > 0) {
              const creditNote: LedgerEntry = {
                id: `apr-lg-${item.id}`,
                date: today,
                partyId: cust.id,
                partyName: cust.name,
                partyType: cust.isWalking ? 'Walking' : 'Customer',
                entryType: 'Payment',
                method: 'Ledger',
                debit: 0,
                credit: item.numericAmount,
                note: `Approved ${item.refCode}: ${item.title}`,
              };
              nextLedger = [creditNote, ...s.ledgerEntries.filter((l) => l.id !== creditNote.id)];
            }
          }
        }

        set({
          products: nextProducts,
          expenses: nextExpenses,
          ledgerEntries: nextLedger,
          approvals: s.approvals.map((a) =>
            a.id === id ? { ...a, status: decision, decidedAt: today } : a
          ),
        });

        const nextState = get();
        void recordRollingSnapshot({
          reason: `${decision.toUpperCase()} ${item.refCode}`,
          invoiceCount: nextState.invoices.length,
          ledgerCount: nextState.ledgerEntries.length,
          productCount: nextState.products.length,
          totalValuation: getStockValuation(nextState.products).totalAmount,
        }).then((snap) => set({ lastBackupAt: snap.createdAt }));

        return {
          ok: true,
          message:
            decision === 'approved'
              ? `Approved ${item.type.toLowerCase()} ${item.refCode} · ${item.amountLabel}`
              : `Rejected ${item.type.toLowerCase()} ${item.refCode} · ${item.title}`,
        };
      },

      undoApprovalDecision: (id) => {
        const s = get();
        const item = s.approvals.find((a) => a.id === id);
        if (!item || item.status === 'pending') {
          return { ok: false, error: 'Nothing to undo for this request' };
        }

        let nextProducts = s.products;
        if (item.status === 'approved') {
          if (item.type === 'Transfer' && item.productId && item.godam && item.toGodam && item.qty) {
            nextProducts = s.products.map((pr) =>
              pr.id === item.productId
                ? {
                    ...pr,
                    stockByGodam: {
                      ...pr.stockByGodam,
                      [item.godam!]: (pr.stockByGodam[item.godam!] || 0) + item.qty!,
                      [item.toGodam!]: Math.max(0, (pr.stockByGodam[item.toGodam!] || 0) - item.qty!),
                    },
                  }
                : pr
            );
          } else if (item.type === 'Write-off' && item.productId && item.godam && item.qty) {
            nextProducts = s.products.map((pr) =>
              pr.id === item.productId
                ? {
                    ...pr,
                    stockByGodam: {
                      ...pr.stockByGodam,
                      [item.godam!]: (pr.stockByGodam[item.godam!] || 0) + item.qty!,
                    },
                  }
                : pr
            );
          }
        }

        set({
          products: nextProducts,
          expenses: s.expenses.filter((e) => e.id !== `apr-exp-${item.id}`),
          ledgerEntries: s.ledgerEntries.filter((l) => l.id !== `apr-lg-${item.id}`),
          approvals: s.approvals.map((a) =>
            a.id === id ? { ...a, status: 'pending', decidedAt: undefined } : a
          ),
        });

        return { ok: true, message: `Restored ${item.refCode} back to pending queue` };
      },

      addScheduleEvent: (raw) => {
        const parsed = CreateScheduleEventSchema.safeParse(raw);
        if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid schedule event' };
        }
        const evt: ScheduleEvent = {
          id: `evt-${Date.now()}`,
          ...parsed.data,
          status: 'open',
          reminderCount: 0,
        };
        set((s) => ({ scheduleEvents: [evt, ...s.scheduleEvents] }));
        return { ok: true, message: `Scheduled "${evt.title}" for ${evt.date}` };
      },

      toggleScheduleEventDone: (id) => {
        set((s) => ({
          scheduleEvents: s.scheduleEvents.map((e) =>
            e.id === id ? { ...e, status: e.status === 'done' ? 'open' : 'done' } : e
          ),
        }));
      },

      bumpCalendarReminder: (id) => {
        set((s) => ({
          scheduleEvents: s.scheduleEvents.map((e) =>
            e.id === id ? { ...e, reminderCount: e.reminderCount + 1 } : e
          ),
        }));
      },

      restoreFromBackup: (payload) => {
        set((s) => ({
          products: payload.products,
          customers: payload.customers,
          suppliers: payload.suppliers.length > 0 ? payload.suppliers : s.suppliers,
          invoices: payload.invoices,
          ledgerEntries: payload.ledgerEntries,
          expenses: payload.expenses,
          shifts: payload.shifts,
          openingCash: payload.openingCash ?? s.openingCash,
          openingBank: payload.openingBank ?? s.openingBank,
          openingPayable: payload.openingPayable ?? s.openingPayable,
          startDate: payload.startDate ?? s.startDate,
        }));
        return {
          ok: true,
          message: `Restored ${payload.invoices.length} invoices and ${payload.products.length} SKUs from backup`,
        };
      },

      resetDemoData: () => {
        set({
          products: INITIAL_PRODUCTS,
          customers: INITIAL_CUSTOMERS,
          suppliers: INITIAL_SUPPLIERS,
          inboundOrders: INITIAL_INBOUND_ORDERS,
          shifts: INITIAL_SHIFTS,
          invoices: INITIAL_INVOICES,
          ledgerEntries: INITIAL_LEDGER_ENTRIES,
          expenses: INITIAL_EXPENSES,
          approvals: INITIAL_APPROVALS,
          scheduleEvents: INITIAL_SCHEDULE_EVENTS,
          openingCash: 185000,
          openingBank: 420000,
          openingPayable: 115000,
          startDate: '2026-11-01',
        });
      },
    }),
    {
      name: 'cadra_radiator_erp_v1',
      version: 2,
      storage: createJSONStorage(() => zustandIdbStorage),
    }
  )
);

export { GODAM_IDS };
