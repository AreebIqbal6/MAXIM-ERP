import { Customer, ExpenseRecord, LedgerEntry } from '../schemas/erpSchemas';

export interface PartyBalance {
  partyId: string;
  partyName: string;
  totalBilled: number;
  totalPaid: number;
  netReceivable: number;
  advanceCredit: number;
}

/**
 * Computes net Receivable or Advance balance for a customer from opening balance + ledger entries.
 */
export function computeCustomerBalance(
  customer: Customer,
  entries: LedgerEntry[]
): PartyBalance {
  let totalBilled = Math.max(0, customer.openingReceivable);
  let totalPaid = 0;

  for (const e of entries) {
    if (e.partyId !== customer.id) continue;
    totalBilled += e.debit;
    totalPaid += e.credit;
  }

  const net = totalBilled - totalPaid;
  return {
    partyId: customer.id,
    partyName: customer.name,
    totalBilled,
    totalPaid,
    netReceivable: net > 0 ? net : 0,
    advanceCredit: net < 0 ? Math.abs(net) : 0,
  };
}

export function computeDailyReceivables(
  entries: LedgerEntry[],
  date: string
): {
  totalCollectedToday: number;
  walkingCollectedToday: number;
  ledgerCollectedToday: number;
  billedToday: number;
} {
  let walkingCollectedToday = 0;
  let ledgerCollectedToday = 0;
  let billedToday = 0;

  for (const e of entries) {
    if (e.date !== date) continue;
    if (e.entryType === 'Bill') {
      billedToday += e.debit;
    }
    if (e.credit > 0) {
      if (e.partyType === 'Walking') {
        walkingCollectedToday += e.credit;
      } else {
        ledgerCollectedToday += e.credit;
      }
    }
  }

  return {
    totalCollectedToday: walkingCollectedToday + ledgerCollectedToday,
    walkingCollectedToday,
    ledgerCollectedToday,
    billedToday,
  };
}

export interface CashDrawerSummary {
  cashInDrawer: number;
  bankBalance: number;
  totalLiquid: number;
  cashInflows: number;
  bankInflows: number;
  cashExpenses: number;
  bankExpenses: number;
  totalExpenses: number;
}

export function computeCashDrawerSummary(
  openingCash: number,
  openingBank: number,
  entries: LedgerEntry[],
  expenses: ExpenseRecord[]
): CashDrawerSummary {
  let cashInflows = 0;
  let bankInflows = 0;

  for (const e of entries) {
    if (e.credit <= 0) continue;
    if (e.method === 'Cash') cashInflows += e.credit;
    if (e.method === 'Bank') bankInflows += e.credit;
  }

  let cashExpenses = 0;
  let bankExpenses = 0;
  for (const ex of expenses) {
    if (ex.method === 'Cash') cashExpenses += ex.amount;
    if (ex.method === 'Bank') bankExpenses += ex.amount;
  }

  const cashInDrawer = openingCash + cashInflows - cashExpenses;
  const bankBalance = openingBank + bankInflows - bankExpenses;

  return {
    cashInDrawer,
    bankBalance,
    totalLiquid: cashInDrawer + bankBalance,
    cashInflows,
    bankInflows,
    cashExpenses,
    bankExpenses,
    totalExpenses: cashExpenses + bankExpenses,
  };
}
