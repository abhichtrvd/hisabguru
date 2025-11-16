import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUser } from "./users";

export const get = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return null;

    const settings = await ctx.db
      .query("settings")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .first();

    return settings;
  },
});

export const upsert = mutation({
  args: {
    defaultCurrency: v.optional(v.string()),
    defaultTaxRate: v.optional(v.number()),
    enableCgstSgstSplit: v.optional(v.boolean()),
    roundingPolicy: v.optional(v.string()),
    companyName: v.optional(v.string()),
    companyGstin: v.optional(v.string()),
    companyAddress: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const existing = await ctx.db
      .query("settings")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, args);
      return existing._id;
    } else {
      const settingsId = await ctx.db.insert("settings", {
        userId: user._id,
        defaultCurrency: args.defaultCurrency || "INR",
        defaultTaxRate: args.defaultTaxRate || 5,
        enableCgstSgstSplit: args.enableCgstSgstSplit ?? true,
        roundingPolicy: args.roundingPolicy || "two_decimals",
        companyName: args.companyName,
        companyGstin: args.companyGstin,
        companyAddress: args.companyAddress,
      });
      return settingsId;
    }
  },
});
