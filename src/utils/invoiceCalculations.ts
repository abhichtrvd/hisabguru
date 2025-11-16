// Utility functions for invoice calculations

export interface LineItemCalculation {
  dp: number;
  orderAmount: number;
  schemeDiscountTotal: number;
  additionalDiscountTotal: number;
  netTaxable: number;
  taxAmount: number;
  cgst?: number;
  sgst?: number;
  lineTotal: number;
  suggestedPrice?: number;
}

export function calculateDP(
  mrp: number,
  discountType: "percent" | "amount",
  discountPct?: number,
  discountAmount?: number
): number {
  if (discountType === "percent" && discountPct !== undefined) {
    return roundToTwo(mrp * (1 - discountPct / 100));
  } else if (discountType === "amount" && discountAmount !== undefined) {
    return roundToTwo(mrp - discountAmount);
  }
  return mrp;
}

export function calculateLineItem(params: {
  mrp: number;
  dealerDiscountType: "percent" | "amount";
  dealerDiscountPct?: number;
  dealerDiscountAmount?: number;
  dpOverride?: number;
  qty: number;
  schemeDiscType: "percent" | "amount";
  schemeDiscPct?: number;
  schemeDiscAmount?: number;
  additionalDiscType: "percent" | "amount";
  additionalDiscPct?: number;
  additionalDiscAmount?: number;
  taxRate: number;
  enableCgstSgst?: boolean;
  profitMarginPct?: number;
}): LineItemCalculation {
  // Calculate DP
  const dp = params.dpOverride !== undefined
    ? params.dpOverride
    : calculateDP(
        params.mrp,
        params.dealerDiscountType,
        params.dealerDiscountPct,
        params.dealerDiscountAmount
      );

  // Order amount
  const orderAmount = roundToTwo(dp * params.qty);

  // Scheme discount
  let schemeDiscountTotal = 0;
  if (params.schemeDiscType === "percent" && params.schemeDiscPct !== undefined) {
    schemeDiscountTotal = roundToTwo(orderAmount * params.schemeDiscPct / 100);
  } else if (params.schemeDiscType === "amount" && params.schemeDiscAmount !== undefined) {
    schemeDiscountTotal = roundToTwo(params.schemeDiscAmount);
  }

  // Additional discount (applied after scheme)
  const afterScheme = orderAmount - schemeDiscountTotal;
  let additionalDiscountTotal = 0;
  if (params.additionalDiscType === "percent" && params.additionalDiscPct !== undefined) {
    additionalDiscountTotal = roundToTwo(afterScheme * params.additionalDiscPct / 100);
  } else if (params.additionalDiscType === "amount" && params.additionalDiscAmount !== undefined) {
    additionalDiscountTotal = roundToTwo(params.additionalDiscAmount);
  }

  // Net taxable
  const netTaxable = Math.max(0, roundToTwo(orderAmount - schemeDiscountTotal - additionalDiscountTotal));

  // Tax
  const taxAmount = roundToTwo(netTaxable * params.taxRate / 100);
  let cgst: number | undefined;
  let sgst: number | undefined;
  if (params.enableCgstSgst) {
    cgst = roundToTwo(taxAmount / 2);
    sgst = roundToTwo(taxAmount / 2);
  }

  // Line total
  const lineTotal = roundToTwo(netTaxable + taxAmount);

  // Suggested price
  let suggestedPrice: number | undefined;
  if (params.profitMarginPct !== undefined && params.qty > 0) {
    const netCostPerUnit = netTaxable / params.qty;
    suggestedPrice = roundToTwo(netCostPerUnit * (1 + params.profitMarginPct / 100));
  }

  return {
    dp,
    orderAmount,
    schemeDiscountTotal,
    additionalDiscountTotal,
    netTaxable,
    taxAmount,
    cgst,
    sgst,
    lineTotal,
    suggestedPrice,
  };
}

export function calculateInferredAdditionalDiscount(
  orderAmount: number,
  schemeDiscountTotal: number,
  targetNetTaxable: number
): { amount: number; percent: number } {
  const afterScheme = orderAmount - schemeDiscountTotal;
  const inferredAmount = afterScheme - targetNetTaxable;
  const inferredPercent = afterScheme > 0 ? (inferredAmount / afterScheme) * 100 : 0;
  
  return {
    amount: roundToTwo(inferredAmount),
    percent: roundToTwo(inferredPercent),
  };
}

export function roundToTwo(num: number): number {
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

export function calculateInvoiceTotals(lineItems: Array<{ netTaxable: number; taxAmount: number; taxRate: number }>) {
  const netTaxableTotal = roundToTwo(lineItems.reduce((sum, item) => sum + item.netTaxable, 0));
  const taxTotal = roundToTwo(lineItems.reduce((sum, item) => sum + item.taxAmount, 0));
  
  // Tax breakdown by rate
  const taxBreakdownMap = new Map<number, number>();
  lineItems.forEach((item) => {
    const current = taxBreakdownMap.get(item.taxRate) || 0;
    taxBreakdownMap.set(item.taxRate, current + item.taxAmount);
  });
  
  const taxBreakdown = Array.from(taxBreakdownMap.entries()).map(([taxRate, taxAmount]) => ({
    taxRate,
    taxAmount: roundToTwo(taxAmount),
  }));

  return {
    netTaxableTotal,
    taxTotal,
    taxBreakdown,
  };
}