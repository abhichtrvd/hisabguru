import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUser } from "./users";

export const create = mutation({
  args: {
    name: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) throw new Error("Not authenticated");

    const workspaceId = await ctx.db.insert("workspaces", {
      name: args.name,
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
