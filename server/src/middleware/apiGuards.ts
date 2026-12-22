/**
 * Auth and role guards for whole route prefixes, mounted in server.ts before
 * the routers: a route added under a guarded prefix is protected by default.
 */
import type { Request } from "express";

import END_POINTS from "../models/endpoints";
import { UserRole } from "../models/types";
import { authMiddleware } from "./authMiddleware";
import { createPrefixGuard, requireRole } from "@yasserzakywafaa/server-core";

const adminOnly = requireRole(UserRole.admin, UserRole.super_admin);

const PUBLIC_PAYMENT_READS = new Set(
  [
    END_POINTS.PAYMENTS.CONFIG,
    END_POINTS.PAYMENTS.GET_PRICES_LIST,
    END_POINTS.PAYMENTS.GET_PRODUCTS_LIST_WITH_PRICES,
  ].map((path) => path.toLowerCase()),
);

const isPublicPaymentRead = (request: Request) =>
  request.method === "GET" &&
  PUBLIC_PAYMENT_READS.has(request.path.toLowerCase().replace(/\/+$/, ""));

const isStripeWebhook = (request: Request) =>
  request.method === "POST" &&
  request.path.toLowerCase().replace(/\/+$/, "") ===
    END_POINTS.PAYMENTS.WEBHOOK.toLowerCase();

export const apiGuard = createPrefixGuard([
  // Admin dashboard: users, roles, blocking, deletion, all stories.
  { prefix: "/api/v1/dashboard", handlers: [authMiddleware, adminOnly] },

  // AI generation: paid model calls and writes to stories. Blog generation
  // has no user-facing client and is an admin tool.
  { prefix: END_POINTS.CREATE.BLOG, handlers: [authMiddleware, adminOnly] },
  { prefix: END_POINTS.LEGACY_OPENAI.BLOG, handlers: [authMiddleware, adminOnly] },
  { prefix: "/api/v1/create", handlers: [authMiddleware] },
  { prefix: "/api/v1/openai/create", handlers: [authMiddleware] },
  { prefix: END_POINTS.LEGACY_OPENAI.STORY_SEO, handlers: [authMiddleware] },

  // A user's own stories; every user's stories is an admin view.
  { prefix: END_POINTS.STORIES.GET_ALL_USER_STORIES, handlers: [authMiddleware] },
  { prefix: END_POINTS.STORIES.GET_USERS_STORIES, handlers: [authMiddleware, adminOnly] },

  // Payments: pricing reads and the signed Stripe webhook stay public.
  {
    prefix: "/api/v1/payments",
    handlers: [authMiddleware],
    except: [isPublicPaymentRead, isStripeWebhook],
  },
  { prefix: END_POINTS.PAYMENTS.GET_SUBSCRIPTION_DETAILS, handlers: [authMiddleware] },
]);
