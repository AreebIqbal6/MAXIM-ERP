import { toWords } from 'number-to-words';

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `Rs ${safe.toLocaleString('en-US', {
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function amountToWordsPkr(amount: number): string {
  const whole = Math.max(0, Math.floor(Number.isFinite(amount) ? amount : 0));
  if (whole === 0) return 'ZERO RUPEES ONLY';
  return `${toWords(whole).toUpperCase()} RUPEES ONLY`;
}
