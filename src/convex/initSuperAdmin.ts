import { internalMutation } from "./_generated/server";
import { v } from "convex/values";

export const setupSuperAdmin = internalMutation({
  args: {},
  handler: async (ctx) => {
    const superAdminEmail = "abhichtrvd@gmail.com";
    
    // Check if super admin already exists
    const existingUser = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", superAdminEmail))
      .first();

    if (existingUser) {
      // Update to admin role if not already
      if (existingUser.role !== "admin") {
        await ctx.db.patch(existingUser._id, {
          role: "admin",
        });
      }
      
      // Create workspace if doesn't exist
      if (!existingUser.workspaceId) {
        const workspaceId = await ctx.db.insert("workspaces", {
          name: "Super Admin Workspace",
          ownerId: existingUser._id,
          isActive: true,
          plan: "enterprise",
          maxUsers: 999,
        });

        await ctx.db.insert("workspaceMembers", {
          workspaceId,
          userId: existingUser._id,
          role: "admin",
          invitedBy: existingUser._id,
          joinedAt: Date.now(),
        });

        await ctx.db.patch(existingUser._id, {
          workspaceId,
        });
      }
      
      return { message: "Super admin updated", userId: existingUser._id };
    }

    return { message: "Super admin will be set up on first login" };
  },
});
