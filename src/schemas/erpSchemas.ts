import { z } from 'zod';

export const GODAM_IDS = ['G1', 'G2', 'G3', 'G4', 'G5'] as const;
export type GodamId = (typeof GODAM_IDS)[number];

export const PRODUCT_CATEGORIES = [
  'Radiator',
  'Tank',
  'Hose Pipe',
  'Heat Exchanger',
  'Oil Cooler',
  'Condenser Coil',
] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const UNIT_MODES = ['pc', 'kg'] as const;
export type UnitMode = (typeof UNIT_MODES)[number];

export const OPERATOR_ROLES = ['owner', 'manager', 'billing_clerk', 'godam_keeper'] as const;
export type OperatorRole = (typeof OPERATOR_ROLES)[number];

export const GodamIdSchema = z.enum(GODAM_IDS);
export const ProductCategorySchema = z.enum(PRODUCT_CATEGORIES);
export const UnitModeSchema = z.enum(UNIT_MODES);

export const CreateProductSchema = z.object({
  sku: z.string().trim().min(2, 'Enter SKU code').max(32),
  brand: z.string().trim().min(2, 'Enter Brand / Make').max(40),
  name: z.string().trim().min(2, 'Enter Product name').max(100),
  category: ProductCategorySchema,
  size: z.string().trim().min(1, 'Enter Size / Spec').max(40),
  rows: z.string().trim().max(24).optional(),
  unitMode: UnitModeSchema,
  avgCost: z.number().nonnegative().max(10000000),
  sellPrice: z.number().positive('Sell rate must be positive').max(10000000),
  kgPerPc: z.number().positive().max(5000),
  reorderPoint: z.number().int().nonnegative().max(10000),
  initialGodam: GodamIdSchema,
  initialQty: z.number().int().nonnegative().max(100000),
});

export const StockIntakeSchema = z.object({
  productId: z.string().min(1, 'Select a product'),
  godam: GodamIdSchema,
  qty: z.number().positive('Quantity must be greater than 0').max(100000),
  unitCost: z.number().nonnegative('Unit cost cannot be negative').max(10000000),
  date: z.string().min(1),
});

export const TransferStockSchema = z
  .object({
    productId: z.string().min(1, 'Select a product'),
    fromGodam: GodamIdSchema,
    toGodam: GodamIdSchema,
    qty: z.number().int().positive('Quantity must be at least 1').max(100000),
  })
  .refine((v) => v.fromGodam !== v.toGodam, {
    message: 'Source and destination godams must be different',
    path: ['toGodam'],
  });

export const InvoiceLineInputSchema = z.object({
  productId: z.string().min(1),
  godam: GodamIdSchema,
  unitMode: UnitModeSchema,
  qty: z.number().positive('Quantity must be greater than 0').max(100000),
  weightKg: z.number().nonnegative().max(1000000).default(0),
  sellRate: z.number().positive('Selling rate must be positive').max(10000000),
});

export const CreateInvoiceSchema = z.object({
  customerId: z.string().min(1, 'Select a customer'),
  paymentMethod: z.enum(['Cash', 'Bank', 'Credit']),
  paidAmount: z.number().nonnegative().max(1000000000),
  date: z.string().min(1),
  dueDate: z.string().optional(),
  lines: z.array(InvoiceLineInputSchema).min(1, 'Add at least one invoice line'),
});

export const PaymentEntrySchema = z.object({
  customerId: z.string().min(1, 'Select a customer'),
  amount: z.number().positive('Amount must be greater than 0').max(1000000000),
  method: z.enum(['Cash', 'Bank']),
  entryType: z.enum(['Payment', 'Advance']),
  date: z.string().min(1),
  note: z.string().trim().max(160),
});

export const SupplierPaymentSchema = z.object({
  supplierId: z.string().min(1, 'Select a supplier'),
  amount: z.number().positive('Amount must be greater than 0').max(1000000000),
  method: z.enum(['Cash', 'Bank']),
  date: z.string().min(1),
  note: z.string().trim().max(160),
});

export const ExpenseEntrySchema = z.object({
  title: z.string().trim().min(2, 'Enter expense description').max(100),
  category: z.enum([
    'Factory Labor',
    'Electricity & Fuel',
    'Freight & Cartage',
    'Materials & Consumables',
    'Rent & Overhead',
  ]),
  amount: z.number().positive('Amount must be greater than 0').max(100000000),
  method: z.enum(['Cash', 'Bank']),
  date: z.string().min(1),
});

export const ShiftClosingSchema = z.object({
  operatorName: z.string().trim().min(2, 'Enter operator name').max(60),
  countedCash: z.number().nonnegative('Counted cash cannot be negative').max(1000000000),
  date: z.string().min(1),
  note: z.string().trim().max(160),
});

export const OpeningBalanceSchema = z.object({
  openingCash: z.number().nonnegative().max(1000000000),
  openingBank: z.number().nonnegative().max(1000000000),
  openingPayable: z.number().nonnegative().max(1000000000),
  startDate: z.string().min(1),
});

export interface StockBatch {
  id: string;
  date: string;
  godam: GodamId;
  qty: number;
  unitCost: number;
}

export interface Product {
  id: string;
  sku: string;
  brand: string;
  name: string;
  category: ProductCategory;
  size: string;
  rows?: string;
  unitMode: UnitMode;
  avgCost: number;
  sellPrice: number;
  kgPerPc: number;
  reorderPoint: number;
  stockByGodam: Record<GodamId, number>;
  batches: StockBatch[];
}

export interface Customer {
  id: string;
  name: string;
  city: string;
  phone?: string;
  isWalking: boolean;
  openingReceivable: number;
}

export interface SupplierPayable {
  id: string;
  vendorName: string;
  city: string;
  phone?: string;
  totalBilled: number;
  totalPaid: number;
  note: string;
}

export interface InboundOrder {
  id: string;
  productId: string;
  productLabel: string;
  targetGodam: GodamId;
  qty: number;
  unitCost: number;
  etaDate: string;
  status: 'In Transit' | 'Received';
}

export interface ShiftClosing {
  id: string;
  date: string;
  operatorName: string;
  expectedCash: number;
  countedCash: number;
  variance: number;
  bankTotal: number;
  note: string;
}

export interface InvoiceLine {
  productId: string;
  productName: string;
  brand: string;
  size: string;
  godam: GodamId;
  unitMode: UnitMode;
  qty: number;
  weightKg: number;
  sellRate: number;
  avgCostSnapshot: number;
  lineTotal: number;
  lineProfit: number;
}

export interface Invoice {
  id: string;
  date: string;
  dueDate?: string;
  customerId: string;
  customerName: string;
  isWalking: boolean;
  paymentMethod: 'Cash' | 'Bank' | 'Credit';
  paidAmount: number;
  subtotal: number;
  totalProfit: number;
  deviceName?: string;
  lines: InvoiceLine[];
}

export type AlertCategory = 'device_activity' | 'overdue_payment' | 'low_stock' | 'approval';
export type AlertSeverity = 'info' | 'warning' | 'critical';

export interface OwnerAlert {
  id: string;
  createdAt: string;
  category: AlertCategory;
  severity: AlertSeverity;
  deviceName: string;
  actorRole: OperatorRole;
  title: string;
  detail: string;
  refId?: string;
  read: boolean;
}

export const OpeningStockUpdateSchema = z.object({
  productId: z.string().min(1, 'Select SKU'),
  godam: GodamIdSchema,
  qty: z.number().int().nonnegative().max(100000),
  avgCost: z.number().nonnegative().max(10000000),
});

export interface LedgerEntry {
  id: string;
  date: string;
  partyId: string;
  partyName: string;
  partyType: 'Customer' | 'Walking' | 'Supplier';
  entryType: 'Opening' | 'Bill' | 'Payment' | 'Advance' | 'Payable';
  method: 'Cash' | 'Bank' | 'Ledger';
  debit: number;
  credit: number;
  note: string;
}

export interface ExpenseRecord {
  id: string;
  date: string;
  title: string;
  category:
    | 'Factory Labor'
    | 'Electricity & Fuel'
    | 'Freight & Cartage'
    | 'Materials & Consumables'
    | 'Rent & Overhead';
  amount: number;
  method: 'Cash' | 'Bank';
}

export const APPROVAL_TYPES = ['Discount', 'Expense', 'Write-off', 'Transfer'] as const;
export type ApprovalType = (typeof APPROVAL_TYPES)[number];
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export const CreateApprovalSchema = z.object({
  type: z.enum(APPROVAL_TYPES),
  title: z.string().trim().min(3, 'Enter request summary').max(120),
  numericAmount: z.number().nonnegative().max(100000000),
  amountLabel: z.string().trim().min(1).max(40),
  targetPartyOrGodam: z.string().trim().min(2, 'Enter party or godam').max(80),
  reason: z.string().trim().min(3, 'Enter justification note').max(200),
  requestedBy: z.string().trim().min(2).max(60),
  requesterRole: z.string().trim().min(2).max(40),
  productId: z.string().optional(),
  godam: GodamIdSchema.optional(),
  toGodam: GodamIdSchema.optional(),
  qty: z.number().int().positive().optional(),
  expenseCategory: z
    .enum([
      'Factory Labor',
      'Electricity & Fuel',
      'Freight & Cartage',
      'Materials & Consumables',
      'Rent & Overhead',
    ])
    .optional(),
});

export interface ApprovalItem {
  id: string;
  refCode: string;
  type: ApprovalType;
  title: string;
  numericAmount: number;
  amountLabel: string;
  targetPartyOrGodam: string;
  reason: string;
  requestedBy: string;
  requesterRole: string;
  requestedAtLabel: string;
  createdDate: string;
  status: ApprovalStatus;
  decidedAt?: string;
  productId?: string;
  godam?: GodamId;
  toGodam?: GodamId;
  qty?: number;
  expenseCategory?: ExpenseRecord['category'];
}

export const SCHEDULE_CATEGORIES = [
  'invoice_due',
  'inbound_batch',
  'collection',
  'tax_audit',
] as const;
export type ScheduleCategory = (typeof SCHEDULE_CATEGORIES)[number];

export const CreateScheduleEventSchema = z.object({
  date: z.string().min(8),
  title: z.string().trim().min(3, 'Enter event title').max(100),
  category: z.enum(SCHEDULE_CATEGORIES),
  partyOrGodam: z.string().trim().min(2).max(80),
  amount: z.number().nonnegative().max(1000000000),
});

export interface ScheduleEvent {
  id: string;
  date: string;
  title: string;
  category: ScheduleCategory;
  partyOrGodam: string;
  amount: number;
  status: 'open' | 'done';
  refId?: string;
  reminderCount: number;
}
