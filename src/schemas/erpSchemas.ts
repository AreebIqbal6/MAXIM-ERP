import { z } from 'zod';

export const GODAM_IDS = ['G1', 'G2', 'G3', 'G4', 'G5'] as const;
export type GodamId = (typeof GODAM_IDS)[number];

export const PRODUCT_CATEGORIES = ['Radiator', 'Tank', 'Hose Pipe'] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const UNIT_MODES = ['pc', 'kg'] as const;
export type UnitMode = (typeof UNIT_MODES)[number];

export const GodamIdSchema = z.enum(GODAM_IDS);
export const ProductCategorySchema = z.enum(PRODUCT_CATEGORIES);
export const UnitModeSchema = z.enum(UNIT_MODES);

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

export const ExpenseEntrySchema = z.object({
  title: z.string().trim().min(2, 'Enter expense description').max(100),
  category: z.enum(['Factory Labor', 'Electricity & Fuel', 'Freight & Cartage', 'Materials & Consumables', 'Rent & Overhead']),
  amount: z.number().positive('Amount must be greater than 0').max(100000000),
  method: z.enum(['Cash', 'Bank']),
  date: z.string().min(1),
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
  isWalking: boolean;
  openingReceivable: number;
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
  customerId: string;
  customerName: string;
  isWalking: boolean;
  paymentMethod: 'Cash' | 'Bank' | 'Credit';
  paidAmount: number;
  subtotal: number;
  totalProfit: number;
  lines: InvoiceLine[];
}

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
  category: 'Factory Labor' | 'Electricity & Fuel' | 'Freight & Cartage' | 'Materials & Consumables' | 'Rent & Overhead';
  amount: number;
  method: 'Cash' | 'Bank';
}
