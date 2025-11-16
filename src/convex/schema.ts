import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { Infer, v } from "convex/values";

// default user roles
export const ROLES = {
  ADMIN: "admin",
  SALES: "sales",
  VIEWER: "viewer",
} as const;

export const roleValidator = v.union(
  v.literal(ROLES.ADMIN),
  v.literal(ROLES.SALES),
  v.literal(ROLES.VIEWER),
);
export type Role = Infer<typeof roleValidator>;

// Invoice status
export const invoiceStatusValidator = v.union(
  v.literal("draft"),
  v.literal("finalized"),
  v.literal("sent"),
  v.literal("paid"),
);

// Discount type
export const discountTypeValidator = v.union(
  v.literal("percent"),
  v.literal("amount"),
);

const schema = defineSchema(
  {
    ...authTables,

    users: defineTable({
      name: v.optional(v.string()),
      image: v.optional(v.string()),
      email: v.optional(v.string()),
      emailVerificationTime: v.optional(v.number()),
      isAnonymous: v.optional(v.boolean()),
      role: roleValidator,
      workspaceId: v.optional(v.id("workspaces")),
      isApproved: v.optional(v.boolean()),
      approvedBy: v.optional(v.id("users")),
      approvedAt: v.optional(v.number()),
      isCoreAdmin: v.optional(v.boolean()),
    }).index("email", ["email"])
      .index("by_workspace", ["workspaceId"])
      .index("by_approval_status", ["isApproved"]),

    // Workspaces for multi-tenancy
    workspaces: defineTable({
      name: v.string(),
      companyName: v.optional(v.string()),
      ownerId: v.id("users"),
      isActive: v.boolean(),
      plan: v.union(v.literal("free"), v.literal("pro"), v.literal("enterprise")),
      maxUsers: v.number(),
    }).index("by_owner", ["ownerId"]),

    // Workspace members
    workspaceMembers: defineTable({
      workspaceId: v.id("workspaces"),
      userId: v.id("users"),
      role: roleValidator,
      invitedBy: v.id("users"),
      joinedAt: v.number(),
    })
      .index("by_workspace", ["workspaceId"])
      .index("by_user", ["userId"])
      .index("by_workspace_and_user", ["workspaceId", "userId"]),

    // Products catalog
    products: defineTable({
      productId: v.string(), // SKU
      productName: v.string(),
      packSize: v.string(),
      mrp: v.number(),
      defaultDealerDiscountPct: v.optional(v.number()),
      defaultTaxRate: v.optional(v.number()),
      isActive: v.boolean(),
      createdBy: v.id("users"),
      workspaceId: v.id("workspaces"),
    })
      .index("by_product_id", ["productId"])
      .index("by_created_by", ["createdBy"])
      .index("by_workspace", ["workspaceId"]),

    // Customers
    customers: defineTable({
      name: v.string(),
      gstin: v.optional(v.string()),
      email: v.optional(v.string()),
      phone: v.optional(v.string()),
      address: v.optional(v.string()),
      isActive: v.boolean(),
      createdBy: v.id("users"),
      workspaceId: v.id("workspaces"),
    })
      .index("by_created_by", ["createdBy"])
      .index("by_gstin", ["gstin"])
      .index("by_workspace", ["workspaceId"]),

    // Invoices
    invoices: defineTable({
      invoiceNo: v.string(),
      customerId: v.optional(v.id("customers")),
      customerName: v.string(),
      customerGstin: v.optional(v.string()),
      salesperson: v.optional(v.string()),
      invoiceDate: v.number(),
      status: invoiceStatusValidator,
      currency: v.string(), // default "INR"
      notes: v.optional(v.string()),
      
      // Totals
      netTaxableTotal: v.number(),
      taxTotal: v.number(),
      roundOffAdjustment: v.number(),
      grandTotal: v.number(),
      
      // Tax breakdown
      taxBreakdown: v.array(
        v.object({
          taxRate: v.number(),
          taxAmount: v.number(),
        })
      ),
      
      createdBy: v.id("users"),
      lastEditedBy: v.optional(v.id("users")),
      version: v.number(),
      workspaceId: v.id("workspaces"),
    })
      .index("by_invoice_no", ["invoiceNo"])
      .index("by_customer", ["customerId"])
      .index("by_created_by", ["createdBy"])
      .index("by_status", ["status"])
      .index("by_workspace", ["workspaceId"]),

    // Invoice line items
    invoiceItems: defineTable({
      invoiceId: v.id("invoices"),
      lineNumber: v.number(),
      
      // Product info
      productId: v.optional(v.string()),
      productName: v.string(),
      packSize: v.string(),
      
      // Pricing
      mrp: v.number(),
      dealerDiscountType: discountTypeValidator,
      dealerDiscountPct: v.optional(v.number()),
      dealerDiscountAmount: v.optional(v.number()),
      dp: v.number(), // computed or manual
      dpManualOverride: v.boolean(),
      
      qty: v.number(),
      orderAmount: v.number(),
      
      // Discounts
      schemeDiscType: discountTypeValidator,
      schemeDiscPct: v.optional(v.number()),
      schemeDiscAmount: v.optional(v.number()),
      schemeDiscountTotal: v.number(),
      
      additionalDiscType: discountTypeValidator,
      additionalDiscPct: v.optional(v.number()),
      additionalDiscAmount: v.optional(v.number()),
      additionalDiscountTotal: v.number(),
      
      // Net and tax
      netTaxable: v.number(),
      taxRate: v.number(),
      taxAmount: v.number(),
      cgst: v.optional(v.number()),
      sgst: v.optional(v.number()),
      
      lineTotal: v.number(),
      
      // Profit margin
      profitMarginPct: v.optional(v.number()),
      suggestedPrice: v.optional(v.number()),
      
      notes: v.optional(v.string()),
    })
      .index("by_invoice", ["invoiceId"])
      .index("by_invoice_and_line", ["invoiceId", "lineNumber"]),

    // Invoice history for audit trail
    invoiceHistory: defineTable({
      invoiceId: v.id("invoices"),
      version: v.number(),
      changeType: v.string(), // "created", "edited", "status_changed", "dp_override", etc.
      changeDescription: v.string(),
      changedBy: v.id("users"),
      timestamp: v.number(),
      previousData: v.optional(v.any()),
    }).index("by_invoice", ["invoiceId"]),

    // Invoice templates
    invoiceTemplates: defineTable({
      name: v.string(),
      customerId: v.optional(v.id("customers")),
      templateData: v.any(), // stores line items structure
      createdBy: v.id("users"),
    }).index("by_created_by", ["createdBy"]),

    // App settings
    settings: defineTable({
      userId: v.id("users"),
      defaultCurrency: v.string(),
      defaultTaxRate: v.number(),
      enableCgstSgstSplit: v.boolean(),
      roundingPolicy: v.string(), // "nearest_rupee", "two_decimals"
      companyName: v.optional(v.string()),
      companyGstin: v.optional(v.string()),
      companyAddress: v.optional(v.string()),
    }).index("by_user", ["userId"]),
  },
  {
    schemaValidation: false,
  },
);

export default schema;