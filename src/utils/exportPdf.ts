import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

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
  pdf.save(`Maxim-Thermal-${invoiceId}.pdf`);
}
