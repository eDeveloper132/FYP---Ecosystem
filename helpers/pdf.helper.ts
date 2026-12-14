import type { serializeBill } from './formatter.helper.js';

type SerializedBill = ReturnType<typeof serializeBill>;

function escapePdfText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

/**
 * Generates a lightweight standards-compliant PDF 1.4 invoice buffer
 * without requiring external PDF rendering libraries.
 */
export function generateBillPdf(bill: SerializedBill): Buffer {
  const lines: string[] = [
    'MEDICAL STORE POS - TAX INVOICE',
    '====================================================',
    `Bill Number : ${bill.billNumber}`,
    `Date        : ${new Date(bill.billDate).toLocaleString()}`,
    `Cashier     : ${bill.cashierName}`,
    `Customer    : ${bill.customerName || 'Walk-in Customer'}`,
    `Phone       : ${bill.customerPhone || 'N/A'}`,
    `Status      : ${bill.cancelled ? 'CANCELLED' : bill.paymentStatus}`,
    '----------------------------------------------------',
    'ITEMS:',
    ...bill.items.map(
      (item, i) =>
        `${i + 1}. ${item.medicineName} [Batch: ${item.batchNumber}] x${item.quantity} @ Rs.${item.unitPrice.toFixed(2)} + GST ${item.gstPercentage}% = Rs.${item.totalAmount.toFixed(2)}`
    ),
    '----------------------------------------------------',
    `Subtotal    : Rs.${bill.subtotal.toFixed(2)}`,
    `Total GST   : Rs.${bill.totalGst.toFixed(2)}`,
    `GRAND TOTAL : Rs.${bill.totalAmount.toFixed(2)}`,
    '----------------------------------------------------',
    'PAYMENTS:',
    ...bill.payments.map(
      (p) => `- ${p.mode} (${p.paymentReference}): Rs.${p.amount.toFixed(2)} [${p.status}]`
    ),
    '====================================================',
    'Thank you for visiting Medical Store POS!'
  ];

  const streamCommands = [
    'BT',
    '/F1 10 Tf',
    '40 780 Td',
    '14 TL',
    ...lines.map((line, idx) => (idx === 0 ? `(${escapePdfText(line)}) Tj` : `T* (${escapePdfText(line)}) Tj`)),
    'ET'
  ].join('\n');

  const objects: string[] = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj',
    '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Courier >> endobj',
    `5 0 obj << /Length ${Buffer.byteLength(streamCommands, 'utf8')} >> stream\n${streamCommands}\nendstream endobj`
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj + '\n';
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    const off = offsets[i] ?? 0;
    pdf += `${String(off).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
}
