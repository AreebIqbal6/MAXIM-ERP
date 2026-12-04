import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import type { Invoice } from '../schemas/erpSchemas';
import { amountToWordsPkr } from './currency';

/**
 * Generates and downloads a crisp A4 PDF from the mounted invoice receipt element.
 * Loaded dynamically only when requested so initial Phone/PC bundle stays tiny.
 */
export async function exportReceiptElementToPdf(
  element: HTMLElement,
  invoiceId: string
): Promise<void> {
  const imgData = await toPng(element, {
    cacheBust: true,
    pixelRatio: 3,
    backgroundColor: '#ffffff',
    width: element.offsetWidth,
    height: element.offsetHeight,
  });

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pdfWidth = pdf.internal.pageSize.getWidth();
  const imgProps = pdf.getImageProperties(imgData);
  const calculatedHeight = (imgProps.height * pdfWidth) / imgProps.width;

  pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, calculatedHeight);
  pdf.save(`Umair-Autos-${invoiceId}.pdf`);
}

/**
 * Generates a headless vectorized A4 PDF byte buffer for silent PC/USB backup
 * without requiring a DOM mount (strictly follows PRD: no internal Godam or Khata balance).
 */
export function buildInvoicePdfBytes(invoice: Invoice): Uint8Array {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(16);
  pdf.setTextColor(24, 27, 32);
  pdf.text('UMAIR AUTOS — WHOLESALE RADIATOR DEALER', 105, 16, { align: 'center' });

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.setTextColor(80, 88, 102);
  pdf.text('SALES BILL  ·  S.M. Waleed: 0333-3018956  ·  M. Umair: 0334-3978359', 105, 22, { align: 'center' });

  pdf.setDrawColor(184, 137, 45);
  pdf.setLineWidth(0.7);
  pdf.line(14, 26, 196, 26);

  pdf.setFontSize(9.5);
  pdf.setTextColor(25, 25, 25);
  pdf.text(`Invoice #: ${invoice.id}`, 14, 33);
  pdf.text(`Date: ${invoice.date}`, 140, 33);
  pdf.text(`Customer: ${invoice.customerName}`, 14, 39);
  pdf.text(`Mode: ${invoice.paymentMethod}`, 140, 39);
  if (invoice.dueDate) {
    pdf.text(`Due Date: ${invoice.dueDate}`, 140, 45);
  }

  let y = 52;
  pdf.setFillColor(243, 245, 248);
  pdf.rect(14, y - 4.5, 182, 7, 'F');
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9);
  pdf.setTextColor(15, 42, 77);
  pdf.text('S.No', 16, y);
  pdf.text('Product Name & Size', 28, y);
  pdf.text('Qty / Wt', 124, y);
  pdf.text('Rate', 152, y);
  pdf.text('Amount', 193, y, { align: 'right' });

  y += 6.5;
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(33, 33, 33);

  invoice.lines.forEach((line, idx) => {
    if (y > 255) {
      pdf.addPage();
      y = 20;
    }
    const label = `${line.brand} ${line.productName} (${line.size})`.slice(0, 56);
    const qtyText =
      line.unitMode === 'kg' ? `${line.qty} pc (${line.weightKg} kg)` : `${line.qty} pc`;
    pdf.text(String(idx + 1), 16, y);
    pdf.text(label, 28, y);
    pdf.text(qtyText, 124, y);
    pdf.text(`Rs ${line.sellRate.toLocaleString()}`, 152, y);
    pdf.text(`Rs ${line.lineTotal.toLocaleString()}`, 193, y, { align: 'right' });
    y += 6;
  });

  y += 4;
  pdf.setDrawColor(15, 42, 77);
  pdf.line(14, y, 196, y);
  y += 7;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  pdf.text(`GRAND TOTAL: Rs ${invoice.subtotal.toLocaleString()}`, 193, y, { align: 'right' });

  y += 5;
  pdf.setFont('helvetica', 'italic');
  pdf.setFontSize(8.5);
  pdf.setTextColor(97, 97, 97);
  pdf.text(`Amount in Words: ${amountToWordsPkr(invoice.subtotal)}`, 14, y);

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8.5);
  pdf.setTextColor(15, 42, 77);
  pdf.line(14, 268, 60, 268);
  pdf.text('Receiver Sign', 37, 273, { align: 'center' });
  pdf.line(150, 268, 196, 268);
  pdf.text('Authorized Sign', 173, 273, { align: 'center' });

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7.5);
  pdf.setTextColor(110, 110, 110);
  pdf.text(
    'Madina Plaza, Shop # G-11, M.A. Jinnah Road, Near Saeed Manzil, Karachi · sheikh_umair1993@hotmail.com',
    105,
    284,
    { align: 'center' }
  );

  return new Uint8Array(pdf.output('arraybuffer'));
}
