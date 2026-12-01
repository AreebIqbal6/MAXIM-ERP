import type { Invoice } from '../schemas/erpSchemas';

/**
 * Normalizes Pakistani phone numbers (e.g. 0331-2448064 -> 923312448064) for wa.me links.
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
  invoice: Invoice,
  options?: { previousBalance?: number; netBalanceDue?: number }
): string {
  const lines = invoice.lines
    .map((line, idx) => {
      const unitDetail =
        line.unitMode === 'kg'
          ? `${line.qty} pc (${line.weightKg} kg) @ Rs ${line.sellRate.toLocaleString()}/kg`
          : `${line.qty} pc @ Rs ${line.sellRate.toLocaleString()}/pc`;
      return `${idx + 1}. *${line.brand} ${line.productName}* [${line.godam}]\n   ${unitDetail} = *Rs ${line.lineTotal.toLocaleString()}*`;
    })
    .join('\n');

  const balanceDue = Math.max(0, invoice.subtotal - invoice.paidAmount);
  const parts = [
    `*MAXIM THERMAL ENGINEERING*`,
    `_Radiators, Coils & Heat Exchanger Solutions_`,
    `--------------------------------`,
    `*Invoice #:* ${invoice.id}`,
    `*Date:* ${invoice.date}`,
    `*Customer:* ${invoice.customerName}`,
    `*Payment:* ${invoice.paymentMethod}`,
    `--------------------------------`,
    lines,
    `--------------------------------`,
    `*Invoice Total:* Rs ${invoice.subtotal.toLocaleString()}`,
    `*Paid:* Rs ${invoice.paidAmount.toLocaleString()}`,
  ];

  if (balanceDue > 0) {
    parts.push(`*Bill Balance:* Rs ${balanceDue.toLocaleString()}`);
  }
  if (typeof options?.previousBalance === 'number' && options.previousBalance > 0) {
    parts.push(`*Previous Ledger Due:* Rs ${options.previousBalance.toLocaleString()}`);
  }
  if (typeof options?.netBalanceDue === 'number' && options.netBalanceDue > 0) {
    parts.push(`*Net Receivable Due:* Rs ${options.netBalanceDue.toLocaleString()}`);
  }

  parts.push(
    `\n_Head Office: Plot #257, Sector 5, Korangi Industrial Area, Karachi_`,
    `_Factory: Rasool Pur, Sheikhupura Rd, Faisalabad · +92 331 2448064_`
  );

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
      ? `*Advance Credit:* Rs ${input.advanceCredit.toLocaleString()}`
      : `*Net Balance Payable:* Rs ${input.netReceivable.toLocaleString()}`;

  return [
    `*MAXIM THERMAL ENGINEERING*`,
    `*ACCOUNT STATEMENT SUMMARY*`,
    `--------------------------------`,
    `*Party:* ${input.partyName} (${input.city})`,
    `*Total Billed:* Rs ${input.totalBilled.toLocaleString()}`,
    `*Total Received:* Rs ${input.totalPaid.toLocaleString()}`,
    statusLine,
    `--------------------------------`,
    `_Please share remittance slip on +92 331 2448064 after transfer._`,
  ].join('\n');
}

export function buildWhatsAppUrl(text: string, rawPhone?: string): string {
  const encoded = encodeURIComponent(text);
  const phone = rawPhone ? formatPhoneNumberForWhatsApp(rawPhone) : '';
  return phone
    ? `https://api.whatsapp.com/send?phone=${phone}&text=${encoded}`
    : `https://api.whatsapp.com/send?text=${encoded}`;
}
