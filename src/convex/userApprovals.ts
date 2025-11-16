import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUser } from "./users";

export const listPendingUsers = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user || user.email !== "abhichtrvd@gmail.com") {
      return [];
    }

    const pendingUsers = await ctx.db
      .query("users")
      .withIndex("by_approval_status", (q) => q.eq("isApproved", false))
      .collect();

    return pendingUsers.filter((u) => !u.isAnonymous);
  },
});

export const approveUser = mutation({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const admin = await getCurrentUser(ctx);
    if (!admin || admin.email !== "abhichtrvd@gmail.com") {
      throw new Error("Only super admin can approve users");
    }

    const userToApprove = await ctx.db.get(args.userId);
    if (!userToApprove) {
      throw new Error("User not found");
    }

    await ctx.db.patch(args.userId, {
      isApproved: true,
      approvedBy: admin._id,
      approvedAt: Date.now(),
      role: "admin",
    });

    // Create workspace for approved user
    const workspaceId = await ctx.db.insert("workspaces", {
      name: `${userToApprove.name || userToApprove.email || "User"} Workspace`,
      ownerId: args.userId,
      isActive: true,
      plan: "free",
      maxUsers: 5,
    });

    await ctx.db.insert("workspaceMembers", {
      workspaceId,
      userId: args.userId,
      role: "admin",
      invitedBy: admin._id,
      joinedAt: Date.now(),
    });

    await ctx.db.patch(args.userId, {
      workspaceId,
    });

    return { success: true };
  },
});

export const rejectUser = mutation({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const admin = await getCurrentUser(ctx);
    if (!admin || admin.email !== "abhichtrvd@gmail.com") {
      throw new Error("Only super admin can reject users");
    }

    // Delete the user account
    await ctx.db.delete(args.userId);

    return { success: true };
  },
});

export const elevateToCoreAdmin = mutation({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const admin = await getCurrentUser(ctx);
    if (!admin || admin.email !== "abhichtrvd@gmail.com") {
      throw new Error("Only super admin can elevate users to core admin");
    }

    const userToElevate = await ctx.db.get(args.userId);
    if (!userToElevate) {
      throw new Error("User not found");
    }

    if (userToElevate.email === "abhichtrvd@gmail.com") {
      throw new Error("User is already the primary super admin");
    }

    // Mark user as core admin by setting a special flag
    await ctx.db.patch(args.userId, {
      isCoreAdmin: true,
    });

    return { success: true };
  },
});

export const revokeCoreAdmin = mutation({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const admin = await getCurrentUser(ctx);
    if (!admin || admin.email !== "abhichtrvd@gmail.com") {
      throw new Error("Only super admin can revoke core admin status");
    }

    const userToRevoke = await ctx.db.get(args.userId);
    if (!userToRevoke) {
      throw new Error("User not found");
    }

    if (userToRevoke.email === "abhichtrvd@gmail.com") {
      throw new Error("Cannot revoke primary super admin status");
    }

    await ctx.db.patch(args.userId, {
      isCoreAdmin: false,
    });

    return { success: true };
  },
});

export const listAllUsers = query({
  args: {},
  handler: async (ctx) => {
    const admin = await getCurrentUser(ctx);
    if (!admin || admin.email !== "abhichtrvd@gmail.com") {
      return [];
    }

    const users = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("isApproved"), true))
      .collect();

    return users.filter((u) => !u.isAnonymous && u.email !== "abhichtrvd@gmail.com");
  },
});