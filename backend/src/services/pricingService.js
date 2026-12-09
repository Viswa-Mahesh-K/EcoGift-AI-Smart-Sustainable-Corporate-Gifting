const GST_RATE = Number(process.env.GST_RATE) || 0.18;

const round2 = (value) => Number((Number(value) || 0).toFixed(2));

/**
 * Determine bulk discount percentage based on total ordered unit quantity.
 */
export const getBulkDiscountRate = (totalUnits) => {
  if (totalUnits >= 100) return 0.12;
  if (totalUnits >= 50) return 0.08;
  if (totalUnits >= 20) return 0.05;
  return 0;
};

/**
 * Calculate quotation pricing strictly on the backend from verified item prices.
 * @param {Array<{ unitPrice: number, quantity: number }>} items
 */
export const calculateQuotationPricing = (items) => {
  let subtotal = 0;
  let totalUnits = 0;

  for (const item of items) {
    const qty = Number(item.quantity) || 0;
    const unitPrice = Number(item.unitPrice) || 0;
    subtotal += unitPrice * qty;
    totalUnits += qty;
  }

  subtotal = round2(subtotal);
  const discountRate = getBulkDiscountRate(totalUnits);
  const discount = round2(subtotal * discountRate);
  const taxableAmount = round2(Math.max(0, subtotal - discount));
  const taxAmount = round2(taxableAmount * GST_RATE);
  const grandTotal = round2(taxableAmount + taxAmount);

  return {
    totalUnits,
    subtotal,
    discountRate,
    discount,
    taxableAmount,
    gstRate: GST_RATE,
    taxAmount,
    grandTotal
  };
};
