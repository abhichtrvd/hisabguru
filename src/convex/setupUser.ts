import { mutation } from "./_generated/server";
import { getCurrentUser } from "./users";

export const ensureWorkspace = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return null;

    // Auto-setup for super admin
    if (user.email === "abhichtrvd@gmail.com" && user.role !== "admin") {
      await ctx.db.patch(user._id, {
        role: "admin",
        isApproved: true,
        approvedBy: user._id,
        approvedAt: Date.now(),
      });
      
      // Create workspace if doesn't exist
      if (!user.workspaceId) {
        const workspaceId = await ctx.db.insert("workspaces", {
          name: "Super Admin Workspace",
          ownerId: user._id,
          isActive: true,
          plan: "enterprise",
          maxUsers: 999,
        });

        await ctx.db.insert("workspaceMembers", {
          workspaceId,
          userId: user._id,
          role: "admin",
          invitedBy: user._id,
          joinedAt: Date.now(),
        });

        await ctx.db.patch(user._id, {
          workspaceId,
        });
      }
    }

    // For new users (not super admin), mark as pending approval
    if (user && user.email !== "abhichtrvd@gmail.com" && user.isApproved === undefined && !user.isAnonymous) {
      await ctx.db.patch(user._id, {
        isApproved: false,
        role: "viewer",
      });
    }

    // Auto-create workspace for approved users
    if (user && !user.workspaceId && !user.isAnonymous && user.isApproved === true) {
      const workspaceId = await ctx.db.insert("workspaces", {
        name: `${user.name || user.email || "My"} Workspace`,
        ownerId: user._id,
        isActive: true,
        plan: "free",
        maxUsers: 5,
      });

      await ctx.db.insert("workspaceMembers", {
        workspaceId,
        userId: user._id,
        role: "admin",
        invitedBy: user._id,
        joinedAt: Date.now(),
      });

      await ctx.db.patch(user._id, {
        workspaceId,
        role: "admin",
      });
    }

    return user;
  },
});
