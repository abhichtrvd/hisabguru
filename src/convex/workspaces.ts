import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUser } from "./users";

export const create = mutation({
  args: {
    name: v.string(),
    companyName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const workspaceId = await ctx.db.insert("workspaces", {
      name: args.name,
      companyName: args.companyName,
      ownerId: user._id,
      isActive: true,
      plan: "free",
      maxUsers: 5,
    });

    // Add creator as admin member
    await ctx.db.insert("workspaceMembers", {
      workspaceId,
      userId: user._id,
      role: "admin",
      invitedBy: user._id,
      joinedAt: Date.now(),
    });

    // Update user's workspace
    await ctx.db.patch(user._id, {
      workspaceId,
      role: "admin",
    });

    return workspaceId;
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];

    // Get all workspaces where user is a member
    const memberships = await ctx.db
      .query("workspaceMembers")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    const workspaces = await Promise.all(
      memberships.map(async (m) => {
        const workspace = await ctx.db.get(m.workspaceId);
        return workspace;
      })
    );

    return workspaces.filter((w) => w !== null);
  },
});

export const getCurrent = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user || !user.workspaceId) return null;

    return await ctx.db.get(user.workspaceId);
  },
});

export const switchWorkspace = mutation({
  args: {
    workspaceId: v.id("workspaces"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    // Verify user is a member of this workspace
    const membership = await ctx.db
      .query("workspaceMembers")
      .withIndex("by_workspace_and_user", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("userId", user._id)
      )
      .first();

    if (!membership) throw new Error("Not a member of this workspace");

    await ctx.db.patch(user._id, {
      workspaceId: args.workspaceId,
      role: membership.role,
    });
  },
});

export const inviteMember = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    email: v.string(),
    role: v.union(v.literal("admin"), v.literal("sales"), v.literal("viewer")),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    // Check if user is admin of this workspace
    const membership = await ctx.db
      .query("workspaceMembers")
      .withIndex("by_workspace_and_user", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("userId", user._id)
      )
      .first();

    if (!membership || membership.role !== "admin") {
      throw new Error("Only admins can invite members");
    }

    // Find user by email
    const invitedUser = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", args.email))
      .first();

    if (!invitedUser) {
      throw new Error("User not found. They need to sign up first.");
    }

    // Check if already a member
    const existingMembership = await ctx.db
      .query("workspaceMembers")
      .withIndex("by_workspace_and_user", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("userId", invitedUser._id)
      )
      .first();

    if (existingMembership) {
      throw new Error("User is already a member");
    }

    // Add as member
    await ctx.db.insert("workspaceMembers", {
      workspaceId: args.workspaceId,
      userId: invitedUser._id,
      role: args.role,
      invitedBy: user._id,
      joinedAt: Date.now(),
    });

    // Update invited user's workspace if they don't have one
    if (!invitedUser.workspaceId) {
      await ctx.db.patch(invitedUser._id, {
        workspaceId: args.workspaceId,
        role: args.role,
      });
    }
  },
});

export const getMembers = query({
  args: {
    workspaceId: v.id("workspaces"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];

    const memberships = await ctx.db
      .query("workspaceMembers")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const members = await Promise.all(
      memberships.map(async (m) => {
        const memberUser = await ctx.db.get(m.userId);
        return {
          ...m,
          user: memberUser,
        };
      })
    );

    return members;
  },
});

export const listAllWorkspaces = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user || user.email !== "abhichtrvd@gmail.com") {
      return [];
    }

    const workspaces = await ctx.db.query("workspaces").collect();
    return workspaces;
  },
});

export const getWorkspaceData = query({
  args: {
    workspaceId: v.id("workspaces"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user || user.email !== "abhichtrvd@gmail.com") {
      throw new Error("Only super admin can view workspace data");
    }

    const workspace = await ctx.db.get(args.workspaceId);
    if (!workspace) return null;

    const invoices = await ctx.db
      .query("invoices")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const customers = await ctx.db
      .query("customers")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const products = await ctx.db
      .query("products")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    const members = await ctx.db
      .query("workspaceMembers")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    return {
      workspace,
      invoices,
      customers,
      products,
      memberCount: members.length,
    };
  },
});

export const updateCompanyName = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    companyName: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const membership = await ctx.db
      .query("workspaceMembers")
      .withIndex("by_workspace_and_user", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("userId", user._id)
      )
      .first();

    if (!membership || membership.role !== "admin") {
      throw new Error("Only admins can update company name");
    }

    await ctx.db.patch(args.workspaceId, {
      companyName: args.companyName,
    });
  },
});

export const resetWorkspaceData = mutation({
  args: {
    workspaceId: v.id("workspaces"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    // Verify user is admin of this workspace
    const membership = await ctx.db
      .query("workspaceMembers")
      .withIndex("by_workspace_and_user", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("userId", user._id)
      )
      .first();

    if (!membership || membership.role !== "admin") {
      throw new Error("Only admins can reset workspace data");
    }

    // Delete all invoices and their items
    const invoices = await ctx.db
      .query("invoices")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    for (const invoice of invoices) {
      // Delete invoice items
      const items = await ctx.db
        .query("invoiceItems")
        .withIndex("by_invoice", (q) => q.eq("invoiceId", invoice._id))
        .collect();
      
      for (const item of items) {
        await ctx.db.delete(item._id);
      }

      // Delete invoice history
      const history = await ctx.db
        .query("invoiceHistory")
        .withIndex("by_invoice", (q) => q.eq("invoiceId", invoice._id))
        .collect();
      
      for (const h of history) {
        await ctx.db.delete(h._id);
      }

      // Delete invoice
      await ctx.db.delete(invoice._id);
    }

    // Delete all customers
    const customers = await ctx.db
      .query("customers")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    for (const customer of customers) {
      await ctx.db.delete(customer._id);
    }

    // Delete all products
    const products = await ctx.db
      .query("products")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    for (const product of products) {
      await ctx.db.delete(product._id);
    }

    return { success: true, message: "Workspace data reset successfully" };
  },
});

export const suspendWorkspace = mutation({
  args: {
    workspaceId: v.id("workspaces"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user || user.email !== "abhichtrvd@gmail.com") {
      throw new Error("Only super admin can suspend workspaces");
    }

    await ctx.db.patch(args.workspaceId, {
      isActive: false,
    });

    return { success: true, message: "Workspace suspended successfully" };
  },
});

export const activateWorkspace = mutation({
  args: {
    workspaceId: v.id("workspaces"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user || user.email !== "abhichtrvd@gmail.com") {
      throw new Error("Only super admin can activate workspaces");
    }

    await ctx.db.patch(args.workspaceId, {
      isActive: true,
    });

    return { success: true, message: "Workspace activated successfully" };
  },
});

export const deleteWorkspace = mutation({
  args: {
    workspaceId: v.id("workspaces"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user || user.email !== "abhichtrvd@gmail.com") {
      throw new Error("Only super admin can delete workspaces");
    }

    // Delete all invoices and their items
    const invoices = await ctx.db
      .query("invoices")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    for (const invoice of invoices) {
      const items = await ctx.db
        .query("invoiceItems")
        .withIndex("by_invoice", (q) => q.eq("invoiceId", invoice._id))
        .collect();
      
      for (const item of items) {
        await ctx.db.delete(item._id);
      }

      const history = await ctx.db
        .query("invoiceHistory")
        .withIndex("by_invoice", (q) => q.eq("invoiceId", invoice._id))
        .collect();
      
      for (const h of history) {
        await ctx.db.delete(h._id);
      }

      await ctx.db.delete(invoice._id);
    }

    // Delete all customers
    const customers = await ctx.db
      .query("customers")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    for (const customer of customers) {
      await ctx.db.delete(customer._id);
    }

    // Delete all products
    const products = await ctx.db
      .query("products")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    for (const product of products) {
      await ctx.db.delete(product._id);
    }

    // Delete all workspace members
    const members = await ctx.db
      .query("workspaceMembers")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();

    for (const member of members) {
      await ctx.db.delete(member._id);
    }

    // Delete the workspace itself
    await ctx.db.delete(args.workspaceId);

    return { success: true, message: "Workspace deleted successfully" };
  },
});