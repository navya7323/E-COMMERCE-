import { jsPDF } from 'jspdf';
import { calculateGstBreakdown } from './commerceEngine';
import type { BusinessSettings } from '@/types/database';
import type { AdminOrderView } from '@/types/admin';

export function buildSequentialInvoiceNumber(settings: BusinessSettings, sequence: number): string {
  const seqStr = String(sequence).padStart(4, '0');
  return `${settings.invoice_prefix}/${settings.invoice_fy_label}/${seqStr}`;
}

/**
 * Generates and downloads a GST-compliant Tax Invoice (when GST-registered)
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
  const seqNumber = invoiceNumber || buildSequentialInvoiceNumber(settings, settings.next_invoice_seq || 1);

  const gst = calculateGstBreakdown({
    settings,
    taxableBaseAmount: order.total_amount,
    deliveryState: deliveryState ?? settings.store_state ?? null,
  });

  // Header Band
  doc.setFillColor(36, 20, 14);
  doc.rect(0, 0, 595, 86, 'F');
  doc.setTextColor(246, 239, 232);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text(settings.brand_name || 'CAKETATTVA', 40, 42);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(settings.tagline || 'THE CAKE EXPERIENCE', 40, 58);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(docTitle, 555, 42, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`No: ${seqNumber}`, 555, 58, { align: 'right' });

  // Seller & Buyer Meta
  doc.setTextColor(35, 20, 14);
  let y = 114;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Sold By:', 40, y);
  doc.text('Billed To:', 320, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  y += 15;
  doc.text(settings.legal_entity_name || settings.brand_name || 'CAKETATTVA', 40, y);
  doc.text(order.customer_name || 'Valued Guest', 320, y);

  y += 13;
  if (settings.store_address) doc.text(`${settings.store_address}`, 40, y);
  if (customerCompanyName) doc.text(`Company: ${customerCompanyName}`, 320, y);

  y += 13;
  const sellerLocation = [settings.store_city, settings.store_state, settings.store_pincode].filter(Boolean).join(', ');
  if (sellerLocation) doc.text(sellerLocation, 40, y);
  if (order.customer_email) doc.text(`Email: ${order.customer_email}`, 320, y);

  y += 13;
  if (settings.gstin) doc.text(`GSTIN: ${settings.gstin}`, 40, y);
  if (customerGstin) doc.text(`Buyer GSTIN: ${customerGstin}`, 320, y);

  y += 13;
  if (settings.fssai_number) doc.text(`FSSAI: ${settings.fssai_number}`, 40, y);
  doc.text(`Order Ref: ${order.order_number} | Date: ${order.created_at.slice(0, 10)}`, 320, y);

  // Line Items Table Header
  y += 28;
  doc.setFillColor(244, 236, 228);
  doc.rect(40, y, 515, 24, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('Item Description', 48, y + 15);
  doc.text('HSN', 280, y + 15);
  doc.text('Qty', 350, y + 15, { align: 'right' });
  doc.text('Rate', 440, y + 15, { align: 'right' });
  doc.text('Amount', 547, y + 15, { align: 'right' });

  y += 38;
  doc.setFont('helvetica', 'normal');
  for (const item of order.items) {
    const desc = `${item.product_name} (${item.variant_label || 'Std'}, ${item.dietary_type})`;
    doc.text(desc.slice(0, 44), 48, y);
    doc.text(settings.hsn_cakes || '1905', 280, y);
    doc.text(String(item.quantity), 350, y, { align: 'right' });
    doc.text(`INR ${item.unit_price.toFixed(2)}`, 440, y, { align: 'right' });
    doc.text(`INR ${item.line_total.toFixed(2)}`, 547, y, { align: 'right' });
    y += 20;
  }

  // Summary Block
  y += 12;
  doc.setDrawColor(210, 195, 180);
  doc.line(320, y, 555, y);
  y += 18;

  const summaryRows: [string, string][] = [
    ['Subtotal', `INR ${order.subtotal.toFixed(2)}`],
  ];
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
    doc.setFontSize(9);
    doc.text(label, 340, y);
    doc.text(val, 547, y, { align: 'right' });
    y += 16;
  }

  y += 6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Grand Total', 340, y);
  doc.text(`INR ${order.total_amount.toFixed(2)}`, 547, y, { align: 'right' });

  y += 32;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(110, 90, 80);
  doc.text(
    `Payment: ${order.payment_method.toUpperCase()} (${order.payment_status}) | Generated by ${settings.brand_name}`,
    40,
    y,
  );

  doc.save(`${order.order_number}-invoice.pdf`);
}
