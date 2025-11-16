/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as auth_emailOtp from "../auth/emailOtp.js";
import type * as customers from "../customers.js";
import type * as http from "../http.js";
import type * as initSuperAdmin from "../initSuperAdmin.js";
import type * as invoiceItems from "../invoiceItems.js";
import type * as invoices from "../invoices.js";
import type * as products from "../products.js";
import type * as settings from "../settings.js";
import type * as setupUser from "../setupUser.js";
import type * as userApprovals from "../userApprovals.js";
import type * as users from "../users.js";
import type * as workspaces from "../workspaces.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  "auth/emailOtp": typeof auth_emailOtp;
  customers: typeof customers;
  http: typeof http;
  initSuperAdmin: typeof initSuperAdmin;
  invoiceItems: typeof invoiceItems;
  invoices: typeof invoices;
  products: typeof products;
  settings: typeof settings;
  setupUser: typeof setupUser;
  userApprovals: typeof userApprovals;
  users: typeof users;
  workspaces: typeof workspaces;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
