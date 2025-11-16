import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUser } from "./users";

export const create = mutation({
  args: {
    name: v.string(),
    gstin: v.optional(v.string()),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user || !user.workspaceId) throw new Error("Not authenticated or no workspace");

    const customerId = await ctx.db.insert("customers", {
      ...args,
      isActive: true,
      createdBy: user._id,
      workspaceId: user.workspaceId,
    });

    return customerId;
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user || !user.workspaceId) return [];

    const customers = await ctx.db
      .query("customers")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", user.workspaceId!))
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();

    return customers;
  },
});

export const getById = query({
  args: { id: v.id("customers") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});
