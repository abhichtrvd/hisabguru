import { api } from "@/convex/_generated/api";
import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth, useQuery } from "convex/react";
import { useMutation } from "convex/react";
import { useEffect, useState } from "react";

export function useAuth() {
  const { isLoading: isAuthLoading, isAuthenticated } = useConvexAuth();
  const userQueryResult = useQuery(api.users.currentUser);
  const { signIn, signOut } = useAuthActions();
  const ensureWorkspace = useMutation(api.setupUser.ensureWorkspace);

  const [isLoading, setIsLoading] = useState(true);

  // Normalize user to be null instead of undefined
  const user = userQueryResult === undefined ? undefined : (userQueryResult ?? null);

  // This effect updates the loading state once auth is loaded and user data is available
  // It ensures we only show content when both authentication state and user data are ready
  useEffect(() => {
    if (!isAuthLoading && user !== undefined) {
      setIsLoading(false);
      
      // Ensure workspace is set up for authenticated users
      if (user && !user.workspaceId && !user.isAnonymous) {
        ensureWorkspace();
      }
    }
  }, [isAuthLoading, user, ensureWorkspace]);

  // Add auto-setup after authentication
  useEffect(() => {
    if (!isAuthLoading && isAuthenticated && user) {
      // Trigger workspace setup if needed
      if (!user.workspaceId && !user.isAnonymous) {
        // This will be handled by a mutation
      }
    }
  }, [isAuthLoading, isAuthenticated, user]);

  return {
    isLoading,
    isAuthenticated,
    user,
    signIn,
    signOut,
  };
}