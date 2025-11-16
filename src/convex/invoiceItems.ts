import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUser } from "./users";

const discountTypeValidator = v.union(v.literal("percent"), v.literal("amount"));

export const create = mutation({
  args: {
    invoiceId: v.id("invoices"),
    lineNumber: v.number(),
    productId: v.optional(v.string()),
    productName: v.string(),
    packSize: v.string(),
    mrp: v.number(),
    dealerDiscountType: discountTypeValidator,
    dealerDiscountPct: v.optional(v.number()),
    dealerDiscountAmount: v.optional(v.number()),
    dp: v.number(),
    dpManualOverride: v.boolean(),
    qty: v.number(),
    orderAmount: v.number(),
    schemeDiscType: discountTypeValidator,
    schemeDiscPct: v.optional(v.number()),
    schemeDiscAmount: v.optional(v.number()),
    schemeDiscountTotal: v.number(),
    additionalDiscType: discountTypeValidator,
    additionalDiscPct: v.optional(v.number()),
    additionalDiscAmount: v.optional(v.number()),
    additionalDiscountTotal: v.number(),
    netTaxable: v.number(),
    taxRate: v.number(),
    taxAmount: v.number(),
    cgst: v.optional(v.number()),
    sgst: v.optional(v.number()),
    lineTotal: v.number(),
    profitMarginPct: v.optional(v.number()),
    suggestedPrice: v.optional(v.number()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const itemId = await ctx.db.insert("invoiceItems", args);

    return itemId;
  },
});

export const listByInvoice = query({
  args: { invoiceId: v.id("invoices") },
  handler: async (ctx, args) => {
    const items = await ctx.db
      .query("invoiceItems")
      .withIndex("by_invoice", (q) => q.eq("invoiceId", args.invoiceId))
      .collect();

    return items.sort((a, b) => a.lineNumber - b.lineNumber);
  },
});

export const update = mutation({
  args: {
    itemId: v.id("invoiceItems"),
    productName: v.optional(v.string()),
    packSize: v.optional(v.string()),
    mrp: v.optional(v.number()),
    dealerDiscountType: v.optional(discountTypeValidator),
    dealerDiscountPct: v.optional(v.number()),
    dealerDiscountAmount: v.optional(v.number()),
    dp: v.optional(v.number()),
    dpManualOverride: v.optional(v.boolean()),
    qty: v.optional(v.number()),
    orderAmount: v.optional(v.number()),
    schemeDiscType: v.optional(discountTypeValidator),
    schemeDiscPct: v.optional(v.number()),
    schemeDiscAmount: v.optional(v.number()),
    schemeDiscountTotal: v.optional(v.number()),
    additionalDiscType: v.optional(discountTypeValidator),
    additionalDiscPct: v.optional(v.number()),
    additionalDiscAmount: v.optional(v.number()),
    additionalDiscountTotal: v.optional(v.number()),
    netTaxable: v.optional(v.number()),
    taxRate: v.optional(v.number()),
    taxAmount: v.optional(v.number()),
    cgst: v.optional(v.number()),
    sgst: v.optional(v.number()),
    lineTotal: v.optional(v.number()),
    profitMarginPct: v.optional(v.number()),
    suggestedPrice: v.optional(v.number()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const { itemId, ...updates } = args;
    await ctx.db.patch(itemId, updates);
  },
});

export const remove = mutation({
  args: { itemId: v.id("invoiceItems") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    await ctx.db.delete(args.itemId);
  },
});
