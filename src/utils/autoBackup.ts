import { idbGet, idbSet } from './idbStorage';
import type {
  Customer,
  ExpenseRecord,
  Invoice,
  LedgerEntry,
  Product,
  ShiftClosing,
  SupplierPayable,
} from '../schemas/erpSchemas';

export interface BackupSnapshotRecord {
  id: string;
  createdAt: string;
  reason: string;
  invoiceCount: number;
  ledgerCount: number;
  productCount: number;
  totalValuation: number;
  sqlPreview: string;
}

const BACKUP_VAULT_KEY = 'maxim_auto_backup_vault_v1';
const LINKED_DIR_NAME_KEY = 'maxim_linked_backup_folder_name';

type DirectoryPickerWindow = Window & {
  showDirectoryPicker?: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<FileSystemDirectoryHandle>;
};

let activeDirectoryHandle: FileSystemDirectoryHandle | null = null;

export function isDirectoryPickerSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof (window as DirectoryPickerWindow).showDirectoryPicker === 'function'
  );
}

export function getLinkedBackupFolderName(): string | null {
  try {
    return localStorage.getItem(LINKED_DIR_NAME_KEY);
  } catch {
    return null;
  }
}

export async function linkLocalBackupDirectory(): Promise<{ ok: boolean; name?: string; error?: string }> {
  const picker = (window as DirectoryPickerWindow).showDirectoryPicker;
  if (!picker) {
    return { ok: false, error: 'Direct folder linking requires Chrome/Edge on Desktop.' };
  }
  try {
    const handle = await picker({ mode: 'readwrite' });
    activeDirectoryHandle = handle;
    localStorage.setItem(LINKED_DIR_NAME_KEY, handle.name);
    return { ok: true, name: handle.name };
  } catch {
    return { ok: false, error: 'Folder selection cancelled.' };
  }
}

function escapeSql(val: string): string {
  return val.replace(/'/g, "''");
}

export function generateInvoiceSql(invoice: Invoice): string {
  const lines = [
    `-- Maxim Thermal Engineering — Invoice Backup (${invoice.id})`,
    `-- Generated: ${new Date().toISOString()}`,
    `INSERT INTO public.invoices (id, invoice_date, customer_name, payment_method, paid_amount, subtotal, total_profit) VALUES ('${escapeSql(invoice.id)}', '${escapeSql(invoice.date)}', '${escapeSql(invoice.customerName)}', '${escapeSql(invoice.paymentMethod)}', ${invoice.paidAmount}, ${invoice.subtotal}, ${invoice.totalProfit});`,
  ];

  for (const line of invoice.lines) {
    lines.push(
      `INSERT INTO public.invoice_lines (invoice_id, product_id, godam_id, unit_mode, qty, weight_kg, sell_rate, avg_cost_snapshot, line_total, line_profit) VALUES ('${escapeSql(invoice.id)}', '${escapeSql(line.productId)}', '${escapeSql(line.godam)}', '${escapeSql(line.unitMode)}', ${line.qty}, ${line.weightKg}, ${line.sellRate}, ${line.avgCostSnapshot}, ${line.lineTotal}, ${line.lineProfit});`
    );
  }
  return lines.join('\n');
}

export async function recordRollingSnapshot(input: {
  reason: string;
  invoiceCount: number;
  ledgerCount: number;
  productCount: number;
  totalValuation: number;
  latestInvoice?: Invoice;
}): Promise<BackupSnapshotRecord> {
  const current = await idbGet<BackupSnapshotRecord[]>(BACKUP_VAULT_KEY, []);
  const entry: BackupSnapshotRecord = {
    id: `BKP-${Date.now()}`,
    createdAt: new Date().toISOString(),
    reason: input.reason,
    invoiceCount: input.invoiceCount,
    ledgerCount: input.ledgerCount,
    productCount: input.productCount,
    totalValuation: input.totalValuation,
    sqlPreview: input.latestInvoice
      ? generateInvoiceSql(input.latestInvoice)
      : `-- Snapshot (${input.reason}) @ ${new Date().toISOString()}`,
  };
  const updated = [entry, ...current].slice(0, 25);
  await idbSet(BACKUP_VAULT_KEY, updated);

  if (input.latestInvoice && activeDirectoryHandle) {
    await writeInvoiceToLinkedFolder(activeDirectoryHandle, input.latestInvoice);
  }

  return entry;
}

export async function getBackupSnapshots(): Promise<BackupSnapshotRecord[]> {
  return idbGet<BackupSnapshotRecord[]>(BACKUP_VAULT_KEY, []);
}

async function writeInvoiceToLinkedFolder(
  rootHandle: FileSystemDirectoryHandle,
  invoice: Invoice
): Promise<boolean> {
  try {
    const dt = new Date(`${invoice.date}T00:00:00Z`);
    const year = String(dt.getUTCFullYear());
    const monthNames = [
      'JANUARY',
      'FEBRUARY',
      'MARCH',
      'APRIL',
      'MAY',
      'JUNE',
      'JULY',
      'AUGUST',
      'SEPTEMBER',
      'OCTOBER',
      'NOVEMBER',
      'DECEMBER',
    ];
    const month = monthNames[dt.getUTCMonth()] || 'GENERAL';
    const dayStr = invoice.date;

    const rootDir = await rootHandle.getDirectoryHandle('MAXIM_ERP_BACKUP', { create: true });
    const ordersDir = await rootDir.getDirectoryHandle('ORDERS', { create: true });
    const yDir = await ordersDir.getDirectoryHandle(year, { create: true });
    const mDir = await yDir.getDirectoryHandle(month, { create: true });
    const dDir = await mDir.getDirectoryHandle(dayStr, { create: true });
    const invDir = await dDir.getDirectoryHandle(invoice.id, { create: true });

    const jsonFile = await invDir.getFileHandle(`${invoice.id}.json`, { create: true });
    const jw = await jsonFile.createWritable();
    await jw.write(JSON.stringify(invoice, null, 2));
    await jw.close();

    const sqlFile = await invDir.getFileHandle(`${invoice.id}.sql`, { create: true });
    const sw = await sqlFile.createWritable();
    await sw.write(generateInvoiceSql(invoice));
    await sw.close();

    return true;
  } catch {
    return false;
  }
}

export async function saveInvoiceBackupBundle(invoice: Invoice): Promise<'folder' | 'download'> {
  if (activeDirectoryHandle) {
    const wrote = await writeInvoiceToLinkedFolder(activeDirectoryHandle, invoice);
    if (wrote) return 'folder';
  }

  const sqlContent = generateInvoiceSql(invoice);
  const blob = new Blob(
    [`${sqlContent}\n\n/* JSON RECOVERY PAYLOAD\n${JSON.stringify(invoice, null, 2)}\n*/`],
    { type: 'text/sql;charset=utf-8' }
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Maxim-Thermal-${invoice.id}-backup.sql`;
  a.click();
  URL.revokeObjectURL(url);
  return 'download';
}

export interface FullErpBackupPayload {
  system?: string;
  exportedAt?: string;
  products: Product[];
  customers: Customer[];
  suppliers: SupplierPayable[];
  invoices: Invoice[];
  ledgerEntries: LedgerEntry[];
  expenses: ExpenseRecord[];
  shifts: ShiftClosing[];
  openingCash?: number;
  openingBank?: number;
  openingPayable?: number;
  startDate?: string;
}

export function downloadFullErpJsonBackup(state: FullErpBackupPayload): void {
  const payload: FullErpBackupPayload = {
    system: 'Maxim Thermal Engineering — Radiator Factory ERP',
    exportedAt: new Date().toISOString(),
    ...state,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Maxim-Thermal-Full-Backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseFullErpJsonBackup(
  rawJson: string
): { ok: true; data: FullErpBackupPayload } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson) as Partial<FullErpBackupPayload>;
    if (
      !parsed ||
      !Array.isArray(parsed.products) ||
      !Array.isArray(parsed.customers) ||
      !Array.isArray(parsed.invoices) ||
      !Array.isArray(parsed.ledgerEntries)
    ) {
      return { ok: false, error: 'Invalid backup file: missing core ERP arrays.' };
    }
    return {
      ok: true,
      data: {
        products: parsed.products,
        customers: parsed.customers,
        suppliers: Array.isArray(parsed.suppliers) ? parsed.suppliers : [],
        invoices: parsed.invoices,
        ledgerEntries: parsed.ledgerEntries,
        expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
        shifts: Array.isArray(parsed.shifts) ? parsed.shifts : [],
        openingCash: typeof parsed.openingCash === 'number' ? parsed.openingCash : undefined,
        openingBank: typeof parsed.openingBank === 'number' ? parsed.openingBank : undefined,
        openingPayable: typeof parsed.openingPayable === 'number' ? parsed.openingPayable : undefined,
        startDate: typeof parsed.startDate === 'string' ? parsed.startDate : undefined,
      },
    };
  } catch {
    return { ok: false, error: 'Backup file is not valid JSON.' };
  }
}
