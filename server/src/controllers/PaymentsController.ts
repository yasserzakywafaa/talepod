import type { NextFunction, Request, Response } from "express";
import { SubscriptionPlanEnum, User } from "../models/types";
import {
  CancelSubscriptionRequestBody,
  createStripeClient,
  createStripePaymentsService,
} from "@yasserzakywafaa/server-core";

import CONFIG from "./../config";
import Stripe from "stripe";
import { getUserDataById } from "../utils/fetchData";
import { updateUserInDb } from "../models/mongoDb/index";

// Stripe keys are environment-scoped (test in dev, live in prod). They are
// resolved here and injected into the shared payments service from server-core.
const secretKey = CONFIG.IS_DEV
  ? CONFIG.STRIPE_TEST_SECRET_KEY
  : CONFIG.STRIPE_LIVE_SECRET_KEY;

const webhookSecret = CONFIG.IS_DEV
  ? CONFIG.STRIPE_TEST_WEBHOOK_SECRET
  : CONFIG.STRIPE_LIVE_WEBHOOK_SECRET;

const publishableKey = CONFIG.IS_DEV
  ? CONFIG.STRIPE_TEST_PUB_KEY
  : CONFIG.STRIPE_LIVE_PUB_KEY;

// Local Stripe client used by the fulfillment hooks below (invoice → subscription).
const stripe = createStripeClient(secretKey ?? "");

// ─── TalePod-specific fulfillment hooks (domain logic kept app-side) ─────────

// One-time pay-per-story purchases settle on checkout.session.completed.
// Grant the purchased story credits to the user.
const handleGrantStoryCredits = async (
  session: Stripe.Checkout.Session,
): Promise<void> => {
  const userId = session.metadata?.userId || session.client_reference_id || "";
  const credits = Number(session.metadata?.credits ?? 1) || 1;

  if (!userId) {
    console.error(
      `❌  Cannot grant story credits — missing userId on session.`,
    );
    return;
  }

  try {
    const user = await getUserDataById(userId);
    const newTotal = (user.storyCredits ?? 0) + credits;

    await updateUserInDb(userId, { storyCredits: newTotal });

    console.log(
      `✅ Granted ${credits} story credit(s) to user ${userId}. New total: ${newTotal}`,
    );
  } catch (error) {
    console.error(`❌  Failed to grant story credits!`, { error });
    throw error;
  }
};

// Subscriptions settle on invoice.payment_succeeded. Upgrade the user to the
// paid plan and record the payment.
const handleUpdateUserSubscription = async (
  invoice: Stripe.Invoice,
): Promise<void> => {
  const subscriptionId = invoice.subscription;
  if (!subscriptionId) {
    console.error(`❌  'subscriptionId' is required!`);
    return;
  }

  try {
    const subscription = await stripe.subscriptions.retrieve(
      subscriptionId as string,
    );
    const subscriptionItem = subscription.items.data[0];

    console.log(`ℹ️ handleUpdateUserSubscription:>>> 1️⃣`, {
      invoice,
      subscriptionId,
      subscription,
      subscriptionItem,
    });

    const user = await getUserDataById(subscription.metadata.userId);
    const userInfoToUpdate: Partial<User> = {
      isPaidUser: true,
      storyCount: 0,
      subscription: {
        id: subscriptionId as string,
        type: subscription.metadata.subscriptionPlan as SubscriptionPlanEnum,
        startDate: new Date(subscription.current_period_start * 1000),
        endDate: new Date(subscription.current_period_end * 1000),
        maxStoriesAllowed:
          CONFIG[
            `MAX_STORIES_LIMIT_${subscription.metadata.subscriptionPlan.toUpperCase()}`
          ],
        paymentHistory: [
          {
            transactionId: `${invoice.id}`,
            amount: invoice.total,
            currency: invoice.currency,
            date: new Date(),
          },
        ],
        paymentStatus: "paid",
        plan: subscriptionItem.plan,
        price: subscriptionItem.price,
      },
      stripeCustomerId: invoice.customer as string,
    };

    console.log("handleUpdateUserSubscription:>>> 2️⃣", {
      user,
      userInfoToUpdate,
      paymentHistory: userInfoToUpdate.subscription?.paymentHistory?.[0],
    });

    await updateUserInDb(subscription.metadata.userId, {
      ...userInfoToUpdate,
    });
  } catch (error) {
    console.error(`❌  Failed to update User Subscription!`, { error });
    return;
  }
};

// Cancel downgrades the user to Free (effective at period end).
const buildCancelSubscriptionUserUpdate = async (args: {
  user: unknown;
  canceledSubscription: Stripe.Subscription;
  requestBody: CancelSubscriptionRequestBody;
}): Promise<Record<string, unknown>> => {
  const { canceledSubscription, requestBody } = args;
  const userStoryCount = requestBody.userStoryCount as number | undefined;

  const updatedUserData: Partial<User> = {
    isPaidUser: false,
    storyCount: userStoryCount,
    subscription: {
      id: canceledSubscription.id,
      type: SubscriptionPlanEnum.Free,
      startDate: new Date(),
      endDate: new Date(),
      paymentStatus: "unpaid",
      plan: canceledSubscription.items.data[0].plan,
      price: canceledSubscription.items.data[0].price,
      maxStoriesAllowed: CONFIG.MAX_STORIES_LIMIT_FREE,
    },
  };

  return updatedUserData as unknown as Record<string, unknown>;
};

// ─── Wire the shared payments service with TalePod's config + hooks ──────────
// The service provides every request handler; GA4 (begin_checkout / purchase)
// is handled by core's tracker, gated on isProd — matching the prior behavior.

const paymentsService = createStripePaymentsService({
  stripe: {
    secretKey: secretKey ?? "",
    webhookSecret: webhookSecret ?? "",
    publishableKey: publishableKey ?? "",
  },
  ga4: {
    isProd: CONFIG.IS_PROD,
    measurementId: CONFIG.GOOGLE_ANALYTICS_MEASUREMENT_ID ?? "",
    apiSecret: CONFIG.GOOGLE_ANALYTICS_API_SECRET ?? "",
    buildTrackingUrl: CONFIG.GOOGLE_ANALYTICS_TRACKING_URL,
  },
  hooks: {
    getUserById: getUserDataById,
    onCheckoutSessionCompleted: handleGrantStoryCredits,
    onInvoicePaymentSucceeded: handleUpdateUserSubscription,
    buildCancelSubscriptionUserUpdate,
    updateUser: (userId, data) => updateUserInDb(userId, data as Partial<User>),
  },
});

// ─── Request hardening in front of the shared handlers ──────────────────────
// server-core 0.19.0 does all of this inside the service; until it is
// published these wrappers keep the handlers from trusting ids in the request.

type Handler = (request: Request, response: Response, next: NextFunction) => unknown;

const authedUser = (request: Request) =>
  (request as Request & { user?: User }).user;

const authedUserId = (request: Request): string | undefined => {
  const id = authedUser(request)?._id;
  return id ? String(id) : undefined;
};

/**
 * Stripe metadata (set by the server at checkout) decides when present; the
 * id on the profile is only a fallback for subscriptions without metadata.
 */
const ownsSubscription = (request: Request, subscription: Stripe.Subscription) => {
  const userId = authedUserId(request);
  if (!userId) return false;
  if (subscription.metadata?.userId) return subscription.metadata.userId === userId;
  const ownId = authedUser(request)?.subscription?.id;
  return !!ownId && ownId === subscription.id;
};

/** Forged events are impossible only with a secret and a signature. */
const webhook: Handler = (request, response, next) => {
  if (!webhookSecret) {
    console.error("❌  Stripe webhook secret is not configured");
    response.status(503).json({ received: false });
    return;
  }
  const signature = request.headers["stripe-signature"];
  if (typeof signature !== "string" || !signature || !Buffer.isBuffer(request.body)) {
    response.status(400).json({ received: false });
    return;
  }
  return paymentsService.webhook(request, response, next);
};

const createCheckoutSession: Handler = (request, response, next) => {
  const userId = authedUserId(request);
  if (!userId) {
    response.status(401).json({ error: "Not signed in" });
    return;
  }
  request.body = request.body ?? {};
  request.body.metadata = { ...(request.body.metadata ?? {}), userId };
  return paymentsService.createCheckoutSession(request, response, next);
};

const getCheckoutSessionData: Handler = async (request, response, next) => {
  const userId = authedUserId(request);
  const sessionId = request.query.sessionId;
  if (!userId) {
    response.status(401).json({ message: "Not signed in" });
    return;
  }
  if (typeof sessionId !== "string" || !sessionId) {
    response.status(400).json({ message: "❌ 'sessionId' is required!" });
    return;
  }
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const owner = session.client_reference_id ?? session.metadata?.userId;
    if (owner !== userId) {
      response.status(404).json({ message: "❌ Session not found" });
      return;
    }
  } catch {
    response.status(404).json({ message: "❌ Session not found" });
    return;
  }
  (request.query as Record<string, unknown>).userId = userId;
  return paymentsService.getCheckoutSessionData(request, response, next);
};

const getSubscriptionDetails: Handler = async (request, response, next) => {
  const subscriptionId = request.query.subscriptionId;
  if (typeof subscriptionId !== "string" || !subscriptionId) {
    response.status(400).json({ message: "❌ 'subscriptionId' is required!" });
    return;
  }
  try {
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    if (!ownsSubscription(request, subscription)) {
      response.status(404).json({ message: "❌ Subscription not found" });
      return;
    }
    response.status(200).json(subscription);
  } catch {
    response.status(404).json({ message: "❌ Subscription not found" });
  }
  void next;
};

const cancelSubscription: Handler = async (request, response, next) => {
  const userId = authedUserId(request);
  const subscriptionId = request.body?.subscriptionId;
  if (!userId) {
    response.status(401).json({ error: "Not signed in" });
    return;
  }
  if (typeof subscriptionId !== "string" || !subscriptionId) {
    response.status(400).json({ error: "'subscriptionId' is required" });
    return;
  }
  try {
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    if (!ownsSubscription(request, subscription)) {
      response.status(404).json({ error: "Subscription not found" });
      return;
    }
  } catch {
    response.status(404).json({ error: "Subscription not found" });
    return;
  }
  request.body = { ...request.body, userId };
  return paymentsService.cancelSubscription(request, response, next);
};

const PaymentsController = {
  config: paymentsService.config,
  webhook,
  getPricesList: paymentsService.getPricesList,
  getProductsListWithPrices: paymentsService.getProductsListWithPrices,
  createCheckoutSession,
  getCheckoutSessionData,
  getSubscriptionDetails,
  cancelSubscription,
  handleWebhookEvents: paymentsService.handleWebhookEvents,
};

export default PaymentsController;
