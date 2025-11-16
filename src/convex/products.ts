import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUser } from "./users";

export const create = mutation({
  args: {
    productId: v.string(),
    productName: v.string(),
    packSize: v.string(),
    mrp: v.number(),
    defaultDealerDiscountPct: v.optional(v.number()),
    defaultTaxRate: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user || !user.workspaceId) throw new Error("Not authenticated or no workspace");

    const productId = await ctx.db.insert("products", {
      ...args,
      isActive: true,
      createdBy: user._id,
      workspaceId: user.workspaceId,
    });

    return productId;
  },
});

export const list = query({
  args: {
    searchTerm: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user || !user.workspaceId) return [];

    let products = await ctx.db
      .query("products")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", user.workspaceId!))
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();

    if (args.searchTerm) {
      const term = args.searchTerm.toLowerCase();
      products = products.filter(
        (p) =>
          p.productName.toLowerCase().includes(term) ||
          p.productId.toLowerCase().includes(term)
      );
    }

    return products;
  },
});

export const getByProductId = query({
  args: { productId: v.string() },
  handler: async (ctx, args) => {
    const product = await ctx.db
      .query("products")
      .withIndex("by_product_id", (q) => q.eq("productId", args.productId))
      .first();

    return product;
  },
});
