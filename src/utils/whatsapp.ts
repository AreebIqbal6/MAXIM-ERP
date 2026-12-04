import type { Invoice } from '../schemas/erpSchemas';

/**
 * Normalizes Pakistani phone numbers (e.g. 0333-3018956 -> 923333018956) for wa.me links.
 */
export function formatPhoneNumberForWhatsApp(rawPhone: string): string {
  if (!rawPhone) return '';
  let digits = rawPhone.replace(/\D/g, '');

  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.startsWith('0') && digits.length === 11) {
    digits = '92' + digits.slice(1);
  } else if (digits.length === 10 && digits.startsWith('3')) {
    digits = '92' + digits;
  }
  return digits;
}

export function generateInvoiceWhatsAppText(
  invoice: Invoice
): string {
  const lines = invoice.lines
    .map((line, idx) => {
      const unitDetail =
        line.unitMode === 'kg'
          ? `${line.qty} pc (${line.weightKg} kg) @ Rs ${line.sellRate.toLocaleString()}/kg`
          : `${line.qty} pc @ Rs ${line.sellRate.toLocaleString()}/pc`;
      return `${idx + 1}. *${line.brand} ${line.productName}*\n   ${unitDetail} = *Rs ${line.lineTotal.toLocaleString()}*`;
    })
    .join('\n');

  const parts = [
    `*UMAIR AUTOS*`,
    `_Wholesale Radiator Dealer · Karachi_`,
    `--------------------------------`,
    `*Bill #:* ${invoice.id}`,
    `*Date:* ${invoice.date}`,
    `*Customer:* ${invoice.customerName}`,
    `*Payment:* ${invoice.paymentMethod}`,
    `--------------------------------`,
    lines,
    `--------------------------------`,
    `*Grand Total:* Rs ${invoice.subtotal.toLocaleString()}`,
    `\n_Madina Plaza, Shop # G-11, M.A. Jinnah Road, Near Saeed Manzil, Karachi_`,
    `_S.M. Waleed: 0333-3018956 · M. Umair: 0334-3978359_`,
  ];

  return parts.join('\n');
}

export function generateLedgerWhatsAppText(input: {
  partyName: string;
  city: string;
  totalBilled: number;
  totalPaid: number;
  netReceivable: number;
  advanceCredit: number;
}): string {
  const statusLine =
    input.advanceCredit > 0
      ? `*Advance Balance:* Rs ${input.advanceCredit.toLocaleString()}`
      : `*Balance Due:* Rs ${input.netReceivable.toLocaleString()}`;

  return [
    `*UMAIR AUTOS — KARACHI*`,
    `*CUSTOMER ACCOUNT SUMMARY*`,
    `--------------------------------`,
    `*Party:* ${input.partyName} (${input.city})`,
    `*Total Billed:* Rs ${input.totalBilled.toLocaleString()}`,
    `*Total Paid:* Rs ${input.totalPaid.toLocaleString()}`,
    statusLine,
    `--------------------------------`,
    `_Madina Plaza, Shop # G-11, M.A. Jinnah Road, Karachi_`,
    `_WhatsApp: 0333-3018956 / 0334-3978359_`,
  ].join('\n');
}

export function buildWhatsAppUrl(text: string, rawPhone?: string): string {
  const encoded = encodeURIComponent(text);
  const phone = rawPhone ? formatPhoneNumberForWhatsApp(rawPhone) : '';
  return phone
    ? `https://api.whatsapp.com/send?phone=${phone}&text=${encoded}`
    : `https://api.whatsapp.com/send?text=${encoded}`;
}
