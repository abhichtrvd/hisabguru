// @ts-nocheck
import { api } from "@/convex/_generated/api";
import { useQuery as useConvexQuery, useMutation as useConvexMutation } from "convex/react";

// Pre-cast all API references to break type inference
export const useQuery = (query: any, args?: any) => useConvexQuery(query, args);
export const useMutation = (mutation: any) => useConvexMutation(mutation);

// Export pre-cast API references
export const apiRefs: any = {
  users: {
    currentUser: api.users.currentUser,
  },
  setupUser: {
    ensureWorkspace: api.setupUser.ensureWorkspace,
  },
  invoices: {
    create: api.invoices.create,
    updateTotals: api.invoices.updateTotals,
  },
  invoiceItems: {
    create: api.invoiceItems.create,
  },
};
