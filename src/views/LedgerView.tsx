import React, { useMemo, useState } from 'react';
import { BookOpen, Plus, UserPlus, WhatsappLogo } from '@phosphor-icons/react';
import { useErpStore } from '../store/useErpStore';
import { computeCustomerBalance, computeDailyReceivables } from '../engine/ledger';
import { buildWhatsAppUrl, generateLedgerWhatsAppText } from '../utils/whatsapp';
import { PartyPaymentDots } from '../components/ActivityDotMatrix';
import { SlidingTabs } from '../components/SlidingTabs';

export const LedgerView: React.FC<{
  initialPartyId?: string;
  onShowToast: (msg: string) => void;
}> = ({ initialPartyId = 'ALL', onShowToast }) => {
  const {
    customers,
    suppliers,
    ledgerEntries,
    recordPayment,
    recordSupplierPayment,
    addCustomer,
  } = useErpStore();

  const [ledgerTab, setLedgerTab] = useState<'receivables' | 'payables'>('receivables');
  const [selectedPartyId, setSelectedPartyId] = useState<string>(initialPartyId);
  const [payCustomerId, setPayCustomerId] = useState(
    initialPartyId !== 'ALL' ? initialPartyId : (customers[1]?.id ?? customers[0]?.id ?? '')
  );
  const [payAmount, setPayAmount] = useState('50000');
  const [payMethod, setPayMethod] = useState<'Cash' | 'Bank'>('Cash');
  const [payType, setPayType] = useState<'Payment' | 'Advance'>('Payment');
  const [payDate, setPayDate] = useState('2026-11-30');
  const [payNote, setPayNote] = useState('');

  const [supId, setSupId] = useState(suppliers[0]?.id ?? '');
  const [supAmount, setSupAmount] = useState('25000');
  const [supMethod, setSupMethod] = useState<'Cash' | 'Bank'>('Bank');
  const [supNote, setSupNote] = useState('');

  const [newCustName, setNewCustName] = useState('');
  const [newCustCity, setNewCustCity] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustOpening, setNewCustOpening] = useState('0');

  const balances = useMemo(
    () => customers.map((c) => ({ customer: c, ...computeCustomerBalance(c, ledgerEntries) })),
    [customers, ledgerEntries]
  );

  const daily = useMemo(
    () => computeDailyReceivables(ledgerEntries, payDate),
    [ledgerEntries, payDate]
  );

  const totalReceivable = balances.reduce((s, b) => s + b.netReceivable, 0);
  const totalAdvance = balances.reduce((s, b) => s + b.advanceCredit, 0);
  const totalPayables = suppliers.reduce(
    (s, sup) => s + Math.max(0, sup.totalBilled - sup.totalPaid),
    0
  );

  const visibleEntries = useMemo(() => {
    if (ledgerTab === 'payables') {
      return ledgerEntries.filter((e) => e.partyType === 'Supplier');
    }
    return selectedPartyId === 'ALL'
      ? ledgerEntries.filter((e) => e.partyType !== 'Supplier')
      : ledgerEntries.filter((e) => e.partyId === selectedPartyId);
  }, [ledgerEntries, selectedPartyId, ledgerTab]);

  const handlePayment = (e: React.FormEvent) => {
    e.preventDefault();
    const res = recordPayment({
      customerId: payCustomerId,
      amount: Number(payAmount),
      method: payMethod,
      entryType: payType,
      date: payDate,
      note: payNote,
    });
    if (res.ok) {
      onShowToast(res.message);
      setPayNote('');
    } else {
      onShowToast(res.error);
    }
  };

  const handleSupplierSettlement = (e: React.FormEvent) => {
    e.preventDefault();
    const res = recordSupplierPayment({
      supplierId: supId,
      amount: Number(supAmount),
      method: supMethod,
      date: payDate,
      note: supNote,
    });
    if (res.ok) {
      onShowToast(res.message);
      setSupNote('');
    } else {
      onShowToast(res.error);
    }
  };

  const handleAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addCustomer(newCustName, newCustCity, Number(newCustOpening), newCustPhone);
    if (res.ok) {
      onShowToast(res.message);
      setNewCustName('');
      setNewCustCity('');
      setNewCustPhone('');
      setNewCustOpening('0');
    } else {
      onShowToast(res.error);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SlidingTabs
          variant="sub-tabs"
          activeId={ledgerTab}
          onChange={setLedgerTab}
          items={[
            { id: 'receivables', label: 'Customer Receivables (Auto-Ledger)' },
            { id: 'payables', label: 'Supplier Payables', badge: suppliers.length },
          ]}
        />
      </div>

      {/* 4 Summary Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <article className="cadra-kpi-hero p-5">
          <div className="text-[12px] text-[var(--text-kpi-hero-muted)]">Total Accounts Receivable</div>
          <div className="text-[26px] font-semibold tracking-[-0.03em] tabular-nums mt-1.5">
            Rs {totalReceivable.toLocaleString()}
          </div>
          <div className="text-[11px] text-[var(--text-kpi-hero-muted)] mt-1">
            Auto-updated on bills &amp; receipts
          </div>
        </article>

        <article className="cadra-kpi-accent p-5">
          <div className="text-[12px] text-[var(--text-kpi-accent-muted)]">Daily Receivable ({payDate})</div>
          <div className="text-[26px] font-semibold tracking-[-0.03em] tabular-nums mt-1.5">
            Rs {daily.totalCollectedToday.toLocaleString()}
          </div>
          <div className="text-[11px] text-[var(--text-kpi-accent-muted)] mt-1 tabular-nums">
            Ledger Rs {daily.ledgerCollectedToday.toLocaleString()} · Walking Rs {daily.walkingCollectedToday.toLocaleString()}
          </div>
        </article>

        <article className="cadra-card p-5">
          <div className="text-[12px] text-[var(--text-secondary)]">Customer Advances</div>
          <div className="text-[26px] font-semibold tracking-[-0.03em] text-[var(--accent-emerald)] tabular-nums mt-1.5">
            Rs {totalAdvance.toLocaleString()}
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-1">Credit held on party accounts</div>
        </article>

        <article className="cadra-card p-5">
          <div className="text-[12px] text-[var(--text-secondary)]">Vendor Payables Due</div>
          <div className="text-[26px] font-semibold tracking-[-0.03em] text-[var(--brand-crimson)] tabular-nums mt-1.5">
            Rs {totalPayables.toLocaleString()}
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-1">{suppliers.length} raw material mills</div>
        </article>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Balances & Entry Forms */}
        <div className="lg:col-span-5 space-y-4">
          {ledgerTab === 'receivables' ? (
            <>
              <section className="cadra-card p-5">
                <h3 className="maxim-bar text-[14px] font-bold text-[var(--text-primary)] mb-3">
                  Party Balances &amp; Activity Dots
                </h3>
                <div className="divide-y divide-[var(--border-subtle)] text-[12px]">
                  <button
                    type="button"
                    onClick={() => setSelectedPartyId('ALL')}
                    className={`w-full py-2 px-2 -mx-2 rounded-lg text-left flex justify-between cursor-pointer ${
                      selectedPartyId === 'ALL' ? 'bg-[var(--bg-surface-subtle)] font-semibold' : ''
                    }`}
                  >
                    <span>All Customer Accounts</span>
                    <span className="tabular-nums">Rs {totalReceivable.toLocaleString()}</span>
                  </button>
                  {balances.map((b) => {
                    const cust = customers.find((c) => c.id === b.partyId);
                    const waLedgerUrl = buildWhatsAppUrl(
                      generateLedgerWhatsAppText({
                        partyName: b.partyName,
                        city: cust?.city ?? 'Local',
                        totalBilled: b.totalBilled,
                        totalPaid: b.totalPaid,
                        netReceivable: b.netReceivable,
                        advanceCredit: b.advanceCredit,
                      }),
                      cust?.phone
                    );
                    return (
                      <div
                        key={b.partyId}
                        className={`py-2 px-2 -mx-2 rounded-lg flex items-center justify-between gap-2 ${
                          selectedPartyId === b.partyId ? 'bg-[var(--bg-surface-subtle)]' : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPartyId(b.partyId);
                            if (!cust?.isWalking) setPayCustomerId(b.partyId);
                          }}
                          className="flex-1 text-left flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="space-y-1">
                            <div className="font-semibold text-[var(--text-primary)]">{b.partyName}</div>
                            <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
                              Billed Rs {b.totalBilled.toLocaleString()} · Paid Rs {b.totalPaid.toLocaleString()}
                            </div>
                            <PartyPaymentDots partyId={b.partyId} entries={ledgerEntries} />
                          </div>
                          <div className="text-right tabular-nums">
                            {b.advanceCredit > 0 ? (
                              <span className="text-[11.5px] font-semibold text-[var(--accent-emerald)]">
                                Adv Rs {b.advanceCredit.toLocaleString()}
                              </span>
                            ) : (
                              <span
                                className={`text-[12px] font-semibold ${
                                  b.netReceivable > 0 ? 'text-[var(--brand-crimson)]' : 'text-[var(--text-muted)]'
                                }`}
                              >
                                Rs {b.netReceivable.toLocaleString()}
                              </span>
                            )}
                          </div>
                        </button>
                        {!cust?.isWalking && (
                          <a
                            href={waLedgerUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={`Send ${b.partyName} statement on WhatsApp`}
                            aria-label={`Send ${b.partyName} statement on WhatsApp`}
                            className="w-8 h-8 rounded-full bg-[var(--brand-whatsapp)]/15 text-[var(--accent-emerald)] hover:bg-[var(--brand-whatsapp)]/30 flex items-center justify-center shrink-0 no-print"
                          >
                            <WhatsappLogo size={15} weight="fill" />
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              <form onSubmit={handlePayment} className="cadra-card p-5 space-y-3 text-[12px]">
                <div className="inline-flex items-center gap-2 text-[13.5px] font-bold maxim-bar text-[var(--text-primary)]">
                  <Plus size={15} />
                  <span>Record Payment / Advance</span>
                </div>
                {(() => {
                  const activeBal = balances.find((x) => x.partyId === payCustomerId)?.netReceivable ?? 0;
                  if (activeBal <= 0) return null;
                  return (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="text-[var(--text-muted)] font-medium">Quick Fill:</span>
                      <button
                        type="button"
                        onClick={() => setPayAmount(String(activeBal))}
                        className="px-2 py-0.5 rounded-full bg-[var(--brand-crimson-soft)] text-[var(--brand-crimson)] font-semibold cursor-pointer tabular-nums"
                      >
                        Full Due (Rs {activeBal.toLocaleString()})
                      </button>
                      <button
                        type="button"
                        onClick={() => setPayAmount(String(Math.round(activeBal / 2)))}
                        className="px-2 py-0.5 rounded-full bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-semibold cursor-pointer tabular-nums"
                      >
                        Half
                      </button>
                      <button
                        type="button"
                        onClick={() => setPayAmount('50000')}
                        className="px-2 py-0.5 rounded-full bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-semibold cursor-pointer tabular-nums"
                      >
                        50k
                      </button>
                    </div>
                  );
                })()}
                <div className="grid grid-cols-2 gap-2.5">
                  <select
                    value={payCustomerId}
                    onChange={(e) => setPayCustomerId(e.target.value)}
                    aria-label="Payment customer"
                    className="col-span-2 px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                  >
                    {customers.filter((c) => !c.isWalking).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.city})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    placeholder="Amount (Rs)"
                    aria-label="Payment amount"
                    className="px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] tabular-nums"
                  />
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as 'Cash' | 'Bank')}
                    aria-label="Payment method"
                    className="px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]"
                  >
                    <option value="Cash">Cash (Drawer)</option>
                    <option value="Bank">Bank Transfer</option>
                  </select>
                  <select
                    value={payType}
                    onChange={(e) => setPayType(e.target.value as 'Payment' | 'Advance')}
                    aria-label="Entry type"
                    className="px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]"
                  >
                    <option value="Payment">Payment</option>
                    <option value="Advance">Advance</option>
                  </select>
                  <input
                    type="date"
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    aria-label="Payment date"
                    className="px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]"
                  />
                  <input
                    type="text"
                    value={payNote}
                    onChange={(e) => setPayNote(e.target.value)}
                    placeholder="Note (e.g. Meezan Bank slip #)"
                    aria-label="Payment note"
                    className="col-span-2 px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2 rounded-full bg-[var(--brand-crimson)] hover:bg-[var(--brand-crimson-hover)] text-white text-[12px] font-semibold cursor-pointer btn-press shadow-xs"
                >
                  Update Ledger &amp; Cash Drawer
                </button>
              </form>

              <form onSubmit={handleAddCustomer} className="cadra-card p-5 space-y-3 text-[12px]">
                <div className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-[var(--text-primary)]">
                  <UserPlus size={15} />
                  <span>Add Party Account</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={newCustName}
                    onChange={(e) => setNewCustName(e.target.value)}
                    placeholder="Party Name"
                    aria-label="New customer name"
                    className="px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]"
                  />
                  <input
                    type="text"
                    value={newCustCity}
                    onChange={(e) => setNewCustCity(e.target.value)}
                    placeholder="City"
                    aria-label="New customer city"
                    className="px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]"
                  />
                  <input
                    type="tel"
                    value={newCustPhone}
                    onChange={(e) => setNewCustPhone(e.target.value)}
                    placeholder="WhatsApp (03xx-xxxxxxx)"
                    aria-label="Customer phone"
                    className="px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]"
                  />
                  <input
                    type="number"
                    min={0}
                    value={newCustOpening}
                    onChange={(e) => setNewCustOpening(e.target.value)}
                    placeholder="Opening Rs"
                    aria-label="Opening balance"
                    className="px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2 rounded-full border border-[var(--border-strong)] text-[12px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] cursor-pointer btn-press"
                >
                  Create Party Ledger
                </button>
              </form>
            </>
          ) : (
            <>
              <section className="cadra-card p-5 space-y-3">
                <h3 className="maxim-bar text-[14px] font-bold text-[var(--text-primary)]">
                  Supplier &amp; Raw Material Mills
                </h3>
                <div className="divide-y divide-[var(--border-subtle)] text-[12px]">
                  {suppliers.map((sup) => {
                    const due = Math.max(0, sup.totalBilled - sup.totalPaid);
                    return (
                      <div key={sup.id} className="py-2.5 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-semibold text-[var(--text-primary)]">{sup.vendorName}</div>
                          <div className="text-[11px] text-[var(--text-muted)]">
                            {sup.city} · {sup.note}
                          </div>
                        </div>
                        <div className="text-right tabular-nums">
                          <div className="font-bold text-[var(--brand-crimson)]">
                            Rs {due.toLocaleString()}
                          </div>
                          <div className="text-[10.5px] text-[var(--text-muted)]">
                            Paid Rs {sup.totalPaid.toLocaleString()}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <form onSubmit={handleSupplierSettlement} className="cadra-card p-5 space-y-3 text-[12px]">
                <div className="inline-flex items-center gap-2 text-[13.5px] font-bold maxim-bar text-[var(--text-primary)]">
                  <Plus size={15} />
                  <span>Pay Supplier / Mill</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <select
                    value={supId}
                    onChange={(e) => setSupId(e.target.value)}
                    aria-label="Supplier"
                    className="col-span-2 px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]"
                  >
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.vendorName} ({s.city})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={supAmount}
                    onChange={(e) => setSupAmount(e.target.value)}
                    placeholder="Amount (Rs)"
                    aria-label="Supplier payment amount"
                    className="px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] tabular-nums"
                  />
                  <select
                    value={supMethod}
                    onChange={(e) => setSupMethod(e.target.value as 'Cash' | 'Bank')}
                    aria-label="Supplier payment method"
                    className="px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]"
                  >
                    <option value="Bank">Bank Transfer</option>
                    <option value="Cash">Cash Drawer</option>
                  </select>
                  <input
                    type="text"
                    value={supNote}
                    onChange={(e) => setSupNote(e.target.value)}
                    placeholder="Challan / IBFT slip reference"
                    aria-label="Supplier payment note"
                    className="col-span-2 px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2 rounded-full bg-[var(--brand-crimson)] hover:bg-[var(--brand-crimson-hover)] text-white text-[12px] font-semibold cursor-pointer btn-press"
                >
                  Settle Supplier Payable
                </button>
              </form>
            </>
          )}
        </div>

        {/* Right: Ledger Journal (Responsive Cards on Phone + Table on PC) */}
        <section className="lg:col-span-7 cadra-card p-5">
          <div className="inline-flex items-center gap-2 text-[14px] font-bold maxim-bar text-[var(--text-primary)] mb-3">
            <BookOpen size={16} />
            <span>
              {ledgerTab === 'payables' ? 'Supplier Settlement Ledger' : 'Auto-Ledger Statement'} (
              {visibleEntries.length} entries)
            </span>
          </div>

          <div className="md:hidden space-y-2.5 max-h-[540px] overflow-y-auto">
            {visibleEntries.map((entry) => (
              <div
                key={entry.id}
                className="p-3 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-[12px] space-y-1 tabular-nums"
              >
                <div className="flex justify-between font-semibold text-[var(--text-primary)]">
                  <span>{entry.partyName}</span>
                  <span>
                    {entry.credit > 0
                      ? `+Rs ${entry.credit.toLocaleString()}`
                      : `Rs ${entry.debit.toLocaleString()}`}
                  </span>
                </div>
                <div className="flex justify-between text-[11px] text-[var(--text-muted)]">
                  <span>{entry.date} · {entry.entryType} ({entry.method})</span>
                  <span>{entry.note}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto max-h-[620px] overflow-y-auto">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[var(--text-muted)]">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Party</th>
                  <th className="py-2 pr-3">Type · Method</th>
                  <th className="py-2 pr-3 text-right">Debit (Bill)</th>
                  <th className="py-2 text-right">Credit (Paid)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] tabular-nums">
                {visibleEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[var(--bg-surface-subtle)]">
                    <td className="py-2.5 pr-3 text-[var(--text-muted)]">{entry.date}</td>
                    <td className="py-2.5 pr-3">
                      <div className="font-semibold text-[var(--text-primary)]">{entry.partyName}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">{entry.note}</div>
                    </td>
                    <td className="py-2.5 pr-3">
                      <span className="px-2 py-0.5 rounded-full bg-[var(--bg-surface-muted)] text-[10.5px] font-medium">
                        {entry.entryType} · {entry.method}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-right font-medium text-[var(--text-primary)]">
                      {entry.debit > 0 ? `Rs ${entry.debit.toLocaleString()}` : '—'}
                    </td>
                    <td className="py-2.5 text-right font-semibold text-[var(--accent-emerald)]">
                      {entry.credit > 0 ? `Rs ${entry.credit.toLocaleString()}` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
