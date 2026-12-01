import React, { useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  DownloadSimple,
  Printer,
  WhatsappLogo,
  X,
} from '@phosphor-icons/react';
import type { Invoice } from '../schemas/erpSchemas';
import { buildWhatsAppUrl, generateInvoiceWhatsAppText } from '../utils/whatsapp';

interface ReceiptModalProps {
  invoice: Invoice | null;
  customerPhone?: string;
  previousLedgerBalance?: number;
  netLedgerDue?: number;
  onClose: () => void;
  onShowToast: (msg: string) => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  invoice,
  customerPhone,
  previousLedgerBalance = 0,
  netLedgerDue = 0,
  onClose,
  onShowToast,
}) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);

  if (!invoice) return null;

  const billBalance = Math.max(0, invoice.subtotal - invoice.paidAmount);
  const qrPayload = JSON.stringify({
    org: 'Maxim Thermal Engineering',
    id: invoice.id,
    date: invoice.date,
    customer: invoice.customerName,
    total: invoice.subtotal,
  });

  const handleDownloadPdf = async () => {
    if (!sheetRef.current) return;
    setDownloading(true);
    try {
      const { exportReceiptElementToPdf } = await import('../utils/exportPdf');
      await exportReceiptElementToPdf(sheetRef.current, invoice.id);
      onShowToast(`Saved Maxim-Thermal-${invoice.id}.pdf`);
    } catch {
      onShowToast('PDF export failed — try Print instead');
    } finally {
      setDownloading(false);
    }
  };

  const whatsappUrl = buildWhatsAppUrl(
    generateInvoiceWhatsAppText(invoice, {
      previousBalance: previousLedgerBalance,
      netBalanceDue: netLedgerDue,
    }),
    customerPhone
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Invoice ${invoice.id}`}
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
    >
      <div className="w-full max-w-2xl cadra-card overflow-hidden animate-[modalIn_180ms_ease-out] my-auto">
        {/* Action Bar */}
        <div className="px-4 py-3 bg-[var(--bg-surface-subtle)] border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 no-print">
          <div className="text-[13px] font-bold text-[var(--text-primary)]">
            Invoice {invoice.id} · Dispatch &amp; Share
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--brand-whatsapp)] hover:bg-[var(--brand-whatsapp-hover)] text-[#072613] text-[12px] font-bold cursor-pointer btn-press"
            >
              <WhatsappLogo size={15} weight="fill" />
              <span>WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--brand-navy)] text-white text-[12px] font-semibold cursor-pointer btn-press disabled:opacity-60"
            >
              <DownloadSimple size={14} weight="bold" />
              <span>{downloading ? 'Saving...' : 'PDF'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-[12px] font-semibold cursor-pointer btn-press"
            >
              <Printer size={14} />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt modal"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Printable Maxim Invoice Sheet */}
        <div className="p-4 sm:p-6 max-h-[78vh] overflow-y-auto bg-white text-[#212121]">
          <div
            ref={sheetRef}
            id="maxim-receipt-sheet"
            className="bg-white text-[#212121] p-4 sm:p-6 border border-[#e0e0e0]"
          >
            {/* Header Lockup */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b-2 border-[#c62828]">
              <div>
                <img
                  src="/brand/maxim-logo-cutout.png"
                  alt="Maxim Thermal Engineering"
                  width={215}
                  height={50}
                  className="h-11 w-auto object-contain"
                />
                <div className="mt-2 text-[10.5px] leading-relaxed text-[#616161]">
                  <div>Head Office: Plot #257, Sector 5, Korangi Industrial Area, Karachi</div>
                  <div>Factory: 3 km 76 R.B Rasool Pur, Sheikhupura Rd, Faisalabad · +92 331 2448064</div>
                </div>
              </div>

              <div className="flex items-start gap-3 sm:text-right">
                <div>
                  <div className="inline-block px-2.5 py-0.5 bg-[#c62828] text-white text-[10.5px] font-bold uppercase tracking-wider">
                    Sales Invoice
                  </div>
                  <div className="text-[18px] font-bold text-[#0f2a4d] tabular-nums mt-1">
                    {invoice.id}
                  </div>
                  <div className="text-[11px] text-[#616161] tabular-nums">
                    Date: <strong className="text-[#212121]">{invoice.date}</strong>
                  </div>
                  <div className="text-[11px] text-[#616161]">
                    Mode: <strong className="text-[#0f2a4d]">{invoice.paymentMethod}</strong>
                  </div>
                </div>
                <div className="p-1 border border-[#e0e0e0] bg-white shrink-0">
                  <QRCodeSVG value={qrPayload} size={58} level="M" />
                </div>
              </div>
            </div>

            {/* Customer Row */}
            <div className="mt-4 p-3 bg-[#f3f5f8] border border-[#e0e0e0] flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <div>
                <span className="text-[#616161]">Billed To: </span>
                <strong className="text-[#0f2a4d] text-[13px]">{invoice.customerName}</strong>
              </div>
              <div className="text-[11px] text-[#616161]">
                Type: <strong>{invoice.isWalking ? 'Walking Counter' : 'Dealer / Ledger Party'}</strong>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left border-collapse text-[11.5px]">
                <thead>
                  <tr className="bg-[#0f2a4d] text-white">
                    <th className="py-2 px-2.5 font-semibold">#</th>
                    <th className="py-2 px-2.5 font-semibold">Item &amp; Spec</th>
                    <th className="py-2 px-2.5 font-semibold">Godam</th>
                    <th className="py-2 px-2.5 font-semibold text-right">Qty / Wt</th>
                    <th className="py-2 px-2.5 font-semibold text-right">Rate</th>
                    <th className="py-2 px-2.5 font-semibold text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e0e0e0]">
                  {invoice.lines.map((line, i) => (
                    <tr key={`${line.productId}-${line.godam}-${i}`}>
                      <td className="py-2 px-2.5 tabular-nums text-[#757575]">{i + 1}</td>
                      <td className="py-2 px-2.5">
                        <div className="font-semibold text-[#212121]">
                          {line.brand} · {line.productName}
                        </div>
                        <div className="text-[10.5px] text-[#616161]">{line.size}</div>
                      </td>
                      <td className="py-2 px-2.5">
                        <span className="px-1.5 py-0.5 bg-[#f3f5f8] border border-[#c9d1dc] text-[#0f2a4d] font-bold text-[10px]">
                          {line.godam}
                        </span>
                      </td>
                      <td className="py-2 px-2.5 text-right tabular-nums">
                        {line.unitMode === 'kg'
                          ? `${line.qty} pc (${line.weightKg} kg)`
                          : `${line.qty} pc`}
                      </td>
                      <td className="py-2 px-2.5 text-right tabular-nums">
                        Rs {line.sellRate.toLocaleString()}/{line.unitMode}
                      </td>
                      <td className="py-2 px-2.5 text-right font-bold text-[#212121] tabular-nums">
                        Rs {line.lineTotal.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals & Ledger Balance Summary */}
            <div className="mt-5 pt-4 border-t border-[#e0e0e0] flex flex-col sm:flex-row justify-between gap-4">
              <div className="text-[11px] text-[#616161] space-y-1 max-w-xs">
                <div className="font-bold text-[#0f2a4d] uppercase tracking-wider text-[10.5px]">
                  Dispatch &amp; Warranty Note
                </div>
                <p className="m-0">
                  All industrial radiators, coolers &amp; coils pressure-tested prior to godam dispatch.
                </p>
              </div>

              <div className="w-full sm:w-64 space-y-1.5 text-[12px] tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[#616161]">Invoice Total</span>
                  <strong className="text-[#212121]">Rs {invoice.subtotal.toLocaleString()}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#616161]">Paid ({invoice.paymentMethod})</span>
                  <strong className="text-[#0d7a4e]">Rs {invoice.paidAmount.toLocaleString()}</strong>
                </div>
                {billBalance > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[#616161]">Bill Balance</span>
                    <strong className="text-[#c62828]">Rs {billBalance.toLocaleString()}</strong>
                  </div>
                )}
                {!invoice.isWalking && (
                  <div className="pt-1.5 border-t border-[#e0e0e0] flex justify-between text-[12.5px]">
                    <span className="font-bold text-[#0f2a4d]">Net Ledger Balance</span>
                    <strong className="text-[#c62828]">Rs {netLedgerDue.toLocaleString()}</strong>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
