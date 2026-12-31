import { jsPDF } from 'jspdf';
import { calculateGstBreakdown } from './commerceEngine';
import type { BusinessSettings } from '@/types/database';
import type { AdminOrderView } from '@/types/admin';

export function buildSequentialInvoiceNumber(settings: BusinessSettings, sequence: number): string {
  const seqStr = String(sequence).padStart(4, '0');
  return `${settings.invoice_prefix}/${settings.invoice_fy_label}/${seqStr}`;
}

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigitsToWords(n: number): string {
  if (n < 20) return ONES[n] ?? '';
  const tens = TENS[Math.floor(n / 10)] ?? '';
  const ones = n % 10 ? ` ${ONES[n % 10] ?? ''}` : '';
  return `${tens}${ones}`;
}

function integerToIndianWords(num: number): string {
  if (num === 0) return 'Zero';
  const crore = Math.floor(num / 10000000);
  const lakh = Math.floor((num % 10000000) / 100000);
  const thousand = Math.floor((num % 100000) / 1000);
  const hundred = Math.floor((num % 1000) / 100);
  const rest = num % 100;

  const parts: string[] = [];
  if (crore) parts.push(`${integerToIndianWords(crore)} Crore`);
  if (lakh) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (hundred) parts.push(`${ONES[hundred] ?? ''} Hundred`);
  if (rest) parts.push(twoDigitsToWords(rest));
  return parts.join(' ');
}

export function amountInWordsInr(amount: number): string {
  const rounded = Math.round(Math.max(0, amount) * 100);
  const rupees = Math.floor(rounded / 100);
  const paise = rounded % 100;
  const rupeePart = `Indian Rupees ${integerToIndianWords(rupees)}`;
  return paise > 0 ? `${rupeePart} and ${twoDigitsToWords(paise)} Paise Only` : `${rupeePart} Only`;
}

/**
 * Generates and downloads a GST-compliant A4 Tax Invoice (when GST-registered)
 * or Artisanal Order Receipt (when is_gst_registered is false) via jsPDF.
 */
export function downloadOrderInvoicePdf(params: {
  order: AdminOrderView;
  settings: BusinessSettings;
  invoiceNumber?: string;
  deliveryState?: string | null;
  customerGstin?: string | null;
  customerCompanyName?: string | null;
}) {
  const { order, settings, invoiceNumber, deliveryState, customerGstin, customerCompanyName } = params;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });

  const isGst = settings.is_gst_registered && Boolean(settings.gstin);
  const docTitle = isGst ? 'TAX INVOICE' : 'ORDER RECEIPT';
  const seqNumber =
    invoiceNumber ||
    order.invoice_number ||
    buildSequentialInvoiceNumber(settings, settings.next_invoice_seq || 1);

  const hasStoredTax =
    Number(order.cgst_total ?? 0) + Number(order.sgst_total ?? 0) + Number(order.igst_total ?? 0) > 0;
  const computedGst = calculateGstBreakdown({
    settings,
    taxableBaseAmount: order.total_amount,
    deliveryState: deliveryState ?? settings.store_state ?? null,
  });

  const gst = hasStoredTax
    ? {
        isGstApplied: true,
        isInterstate: Number(order.igst_total ?? 0) > 0,
        cgstAmount: Number(order.cgst_total ?? 0),
        sgstAmount: Number(order.sgst_total ?? 0),
        igstAmount: Number(order.igst_total ?? 0),
        totalTax:
          Math.round(
            (Number(order.cgst_total ?? 0) + Number(order.sgst_total ?? 0) + Number(order.igst_total ?? 0)) *
              100,
          ) / 100,
        taxableValue:
          Math.round(
            (order.total_amount -
              (Number(order.cgst_total ?? 0) + Number(order.sgst_total ?? 0) + Number(order.igst_total ?? 0))) *
              100,
          ) / 100,
        grandTotal: order.total_amount,
      }
    : computedGst;

  const placeOfSupply = [
    deliveryState || settings.store_state || 'Same State',
    !gst.isInterstate && settings.business_state_code ? `(Code: ${settings.business_state_code})` : '',
  ]
    .filter(Boolean)
    .join(' ');

  // Header Band
  doc.setFillColor(36, 20, 14);
  doc.rect(0, 0, 595, 86, 'F');
  doc.setTextColor(246, 239, 232);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(settings.trade_name || settings.brand_name || 'CAKETATTVA', 40, 40);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(settings.tagline || 'THE CAKE EXPERIENCE', 40, 56);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(docTitle, 555, 38, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Invoice No: ${seqNumber}`, 555, 54, { align: 'right' });
  doc.text(`Date: ${order.created_at.slice(0, 10)}`, 555, 68, { align: 'right' });

  // Seller & Buyer Meta
  doc.setTextColor(35, 20, 14);
  let y = 112;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('Sold By (Supplier):', 40, y);
  doc.text('Billed / Shipped To:', 315, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  let leftY = y + 14;
  let rightY = y + 14;

  doc.text(settings.legal_entity_name || settings.brand_name || 'CAKETATTVA', 40, leftY);
  leftY += 12;
  if (settings.store_address) {
    doc.text(settings.store_address.slice(0, 48), 40, leftY);
    leftY += 12;
  }
  const sellerLoc = [
    settings.store_city,
    settings.store_state,
    settings.store_pincode,
    settings.business_state_code ? `State Code ${settings.business_state_code}` : null,
  ]
    .filter(Boolean)
    .join(', ');
  if (sellerLoc) {
    doc.text(sellerLoc.slice(0, 52), 40, leftY);
    leftY += 12;
  }
  if (settings.gstin) {
    doc.text(`GSTIN: ${settings.gstin}`, 40, leftY);
    leftY += 12;
  }
  if (settings.pan) {
    doc.text(`PAN: ${settings.pan}`, 40, leftY);
    leftY += 12;
  }
  if (settings.fssai_number) {
    doc.text(`FSSAI: ${settings.fssai_number}`, 40, leftY);
    leftY += 12;
  }

  doc.text(order.customer_name || 'Valued Guest', 315, rightY);
  rightY += 12;
  if (customerCompanyName) {
    doc.text(`Company: ${customerCompanyName}`, 315, rightY);
    rightY += 12;
  }
  if (customerGstin) {
    doc.text(`Buyer GSTIN: ${customerGstin}`, 315, rightY);
    rightY += 12;
  }
  if (order.customer_email) {
    doc.text(`Email: ${order.customer_email}`, 315, rightY);
    rightY += 12;
  }
  if (order.customer_phone) {
    doc.text(`Phone: ${order.customer_phone}`, 315, rightY);
    rightY += 12;
  }
  doc.text(`Order Ref: ${order.order_number}`, 315, rightY);
  rightY += 12;
  doc.text(`Place of Supply: ${placeOfSupply}`, 315, rightY);
  rightY += 12;

  y = Math.max(leftY, rightY) + 14;

  // Line Items Table Header
  doc.setFillColor(244, 236, 228);
  doc.rect(40, y, 515, 22, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Item Description', 46, y + 14);
  doc.text('HSN', 250, y + 14);
  doc.text('Qty', 298, y + 14, { align: 'right' });
  doc.text('Rate', 368, y + 14, { align: 'right' });
  doc.text('Taxable', 446, y + 14, { align: 'right' });
  doc.text('Total', 548, y + 14, { align: 'right' });

  y += 34;
  doc.setFont('helvetica', 'normal');
  const effectiveRate = isGst ? Number(settings.default_gst_rate_pct ?? 5) : 0;
  for (const item of order.items) {
    const desc = `${item.product_name} (${item.variant_label || 'Std'})`;
    const lineTaxable =
      isGst && effectiveRate > 0 && settings.prices_include_tax
        ? Math.round((item.line_total / (1 + effectiveRate / 100)) * 100) / 100
        : item.line_total;
    doc.text(desc.slice(0, 38), 46, y);
    doc.text(settings.hsn_cakes || '1905', 250, y);
    doc.text(String(item.quantity), 298, y, { align: 'right' });
    doc.text(`INR ${item.unit_price.toFixed(2)}`, 368, y, { align: 'right' });
    doc.text(`INR ${lineTaxable.toFixed(2)}`, 446, y, { align: 'right' });
    doc.text(`INR ${item.line_total.toFixed(2)}`, 548, y, { align: 'right' });
    y += 18;
  }

  // Summary Block
  y += 10;
  doc.setDrawColor(210, 195, 180);
  doc.line(315, y, 555, y);
  y += 16;

  const summaryRows: [string, string][] = [['Subtotal', `INR ${order.subtotal.toFixed(2)}`]];
  if (order.discount_amount > 0) {
    summaryRows.push(['Discount', `-INR ${order.discount_amount.toFixed(2)}`]);
  }
  if (order.delivery_fee > 0) {
    summaryRows.push(['Delivery Fee', `INR ${order.delivery_fee.toFixed(2)}`]);
  }
  if (order.slot_surcharge > 0) {
    summaryRows.push(['Midnight Slot Surcharge', `INR ${order.slot_surcharge.toFixed(2)}`]);
  }

  if (gst.isGstApplied) {
    summaryRows.push(['Taxable Value', `INR ${gst.taxableValue.toFixed(2)}`]);
    const halfRate = (settings.default_gst_rate_pct / 2).toFixed(2);
    if (gst.isInterstate) {
      summaryRows.push([`IGST (${settings.default_gst_rate_pct}%)`, `INR ${gst.igstAmount.toFixed(2)}`]);
    } else {
      summaryRows.push([`CGST (${halfRate}%)`, `INR ${gst.cgstAmount.toFixed(2)}`]);
      summaryRows.push([`SGST (${halfRate}%)`, `INR ${gst.sgstAmount.toFixed(2)}`]);
    }
  }

  for (const [label, val] of summaryRows) {
    doc.setFontSize(8.5);
    doc.text(label, 335, y);
    doc.text(val, 548, y, { align: 'right' });
    y += 15;
  }

  y += 6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('Grand Total', 335, y);
  doc.text(`INR ${order.total_amount.toFixed(2)}`, 548, y, { align: 'right' });

  if (Number(order.refunded_amount ?? 0) > 0) {
    y += 15;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text('Refunded Amount', 335, y);
    doc.text(`-INR ${Number(order.refunded_amount).toFixed(2)}`, 548, y, { align: 'right' });
  }

  // Amount in Words
  y += 22;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(`Amount in Words: ${amountInWordsInr(order.total_amount)}`, 40, y);

  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(110, 90, 80);
  doc.text(
    `Payment: ${order.payment_method.toUpperCase()} (${order.payment_status})${order.razorpay_payment_id ? ` | Payment ID: ${order.razorpay_payment_id}` : ''}`,
    40,
    y,
  );

  if (settings.invoice_terms) {
    y += 16;
    doc.text(`Terms: ${settings.invoice_terms.slice(0, 95)}`, 40, y);
  }
  if (settings.invoice_footer_notes) {
    y += 13;
    doc.text(settings.invoice_footer_notes.slice(0, 95), 40, y);
  }

  // Authorized Signatory Block
  const sigY = Math.max(y + 36, 730);
  doc.setTextColor(35, 20, 14);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(`For ${settings.legal_entity_name || settings.brand_name || 'CAKETATTVA'}`, 555, sigY, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.text('Authorized Signatory', 555, sigY + 24, { align: 'right' });

  doc.save(`${order.order_number}-invoice.pdf`);
}
