import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUser } from "./users";
import { Id } from "./_generated/dataModel";

export const create = mutation({
  args: {
    customerId: v.optional(v.id("customers")),
    customerName: v.string(),
    customerGstin: v.optional(v.string()),
    salesperson: v.optional(v.string()),
    invoiceDate: v.number(),
    currency: v.string(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user || !user.workspaceId) throw new Error("Not authenticated or no workspace");

    // Generate invoice number for this workspace
    const workspaceInvoices = await ctx.db
      .query("invoices")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", user.workspaceId!))
      .collect();
    const invoiceNo = `INV-${String(workspaceInvoices.length + 1).padStart(6, "0")}`;

    const invoiceId = await ctx.db.insert("invoices", {
      invoiceNo,
      customerId: args.customerId,
      customerName: args.customerName,
      customerGstin: args.customerGstin,
      salesperson: args.salesperson,
      invoiceDate: args.invoiceDate,
      status: "draft",
      currency: args.currency,
      notes: args.notes,
      netTaxableTotal: 0,
      taxTotal: 0,
      roundOffAdjustment: 0,
      grandTotal: 0,
      taxBreakdown: [],
      createdBy: user._id,
      version: 1,
      workspaceId: user.workspaceId,
    });

    // Add to history
    await ctx.db.insert("invoiceHistory", {
      invoiceId,
      version: 1,
      changeType: "created",
      changeDescription: "Invoice created",
      changedBy: user._id,
      timestamp: Date.now(),
    });

    return invoiceId;
  },
});

export const list = query({
  args: {
    status: v.optional(v.union(v.literal("draft"), v.literal("finalized"), v.literal("sent"), v.literal("paid"))),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user || !user.workspaceId) return [];

    let invoices = await ctx.db
      .query("invoices")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", user.workspaceId!))
      .order("desc")
      .collect();

    if (args.status) {
      invoices = invoices.filter((inv) => inv.status === args.status);
    }

    return invoices;
  },
});

export const getById = query({
  args: { id: v.id("invoices") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

export const updateTotals = mutation({
  args: {
    invoiceId: v.id("invoices"),
    netTaxableTotal: v.number(),
    taxTotal: v.number(),
    roundOffAdjustment: v.number(),
    grandTotal: v.number(),
    taxBreakdown: v.array(
      v.object({
        taxRate: v.number(),
        taxAmount: v.number(),
      })
    ),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    await ctx.db.patch(args.invoiceId, {
      netTaxableTotal: args.netTaxableTotal,
      taxTotal: args.taxTotal,
      roundOffAdjustment: args.roundOffAdjustment,
      grandTotal: args.grandTotal,
      taxBreakdown: args.taxBreakdown,
      lastEditedBy: user._id,
    });
  },
});

export const updateStatus = mutation({
  args: {
    invoiceId: v.id("invoices"),
    status: v.union(v.literal("draft"), v.literal("finalized"), v.literal("sent"), v.literal("paid")),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const invoice = await ctx.db.get(args.invoiceId);
    if (!invoice) throw new Error("Invoice not found");

    await ctx.db.patch(args.invoiceId, {
      status: args.status,
      lastEditedBy: user._id,
    });

    await ctx.db.insert("invoiceHistory", {
      invoiceId: args.invoiceId,
      version: invoice.version,
      changeType: "status_changed",
      changeDescription: `Status changed to ${args.status}`,
      changedBy: user._id,
      timestamp: Date.now(),
    });
  },
});
