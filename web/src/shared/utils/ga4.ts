import APP_CONSTANTS from "src/application/shared/app_constants";
import { isServerRendering } from "@yasserzakywafaa/client-core/web/framework";
import { createGa4Tracker } from "@yasserzakywafaa/client-core/web";
import type { LoadGa4Options } from "@yasserzakywafaa/client-core/web/analytics";

export interface Ga4PageViewParams {
  page_path: string;
  page_title: string;
  page_location: string;
}

export type AnalyticsEventName =
  | "create_story"
  | "subscribe_click"
  | "buy_story_click"
  | "sign_up"
  | "login"
  | "share"
  | "nav_click"
  | "cta_click"
  | "story_card_click"
  | "story_upgrade_click"
  | "pricing_modal_open"
  | "blog_card_click"
  | "contact_submit"
  | "story_view"
  | "scroll_depth"
  | "library_filter_apply"
  | "library_source_change";

export type AnalyticsEventParams = Record<
  string,
  string | number | boolean | undefined
>;

type GtagEventParams = Record<string, string | number | boolean | undefined>;

type GtagCommand = "js" | "config" | "event" | "consent";

declare global {
  interface Window {
    gtag?: (
      command: GtagCommand,
      targetOrEventName: string | Date,
      params?: GtagEventParams,
    ) => void;
  }
}

export const isGa4Enabled = (): boolean =>
  APP_CONSTANTS.IS_PROD &&
  Boolean(APP_CONSTANTS.GOOGLE_ANALYTICS_ID) &&
  !isServerRendering();

const cspNonce = (): string | undefined =>
  typeof document === "undefined"
    ? undefined
    : document.querySelector('meta[name="csp-nonce"]')?.getAttribute("content") ?? undefined;

/**
 * Options for <Analytics> (client-core): production host only, no bots, headless or
 * automated browsers, previews or team browsers opted out with ?internal=1.
 */
export const getGa4Options = (): LoadGa4Options => ({
  measurementId: APP_CONSTANTS.GOOGLE_ANALYTICS_ID,
  enabled: isGa4Enabled(),
  allowedHosts: ["www.talepod.com", "talepod.com"],
  nonce: cspNonce(),
});

// gtag dispatch (enablement gate + window.gtag call) is provided by client-core.
const tracker = createGa4Tracker({ isEnabled: isGa4Enabled });

export const trackGa4PageView = (params: Ga4PageViewParams): void =>
  tracker.trackGa4PageView(params);

/**
 * GA4 reads event parameters named source, medium or campaign as the session's
 * traffic source, so an event like { source: "contact_form" } showed up in GA as a
 * referrer. Send them under event_* names instead.
 */
const RESERVED_PARAMS: Record<string, string> = {
  source: "event_source",
  medium: "event_medium",
  campaign: "event_campaign",
};

const withoutReservedParams = (params: AnalyticsEventParams): AnalyticsEventParams =>
  Object.fromEntries(
    Object.entries(params).map(([key, value]) => [RESERVED_PARAMS[key] ?? key, value]),
  );

/** Custom interaction events (clicks, conversions) — sent directly to GA4 via gtag. */
export const trackGa4Event = (
  eventName: string,
  params: AnalyticsEventParams = {},
): void => tracker.trackGa4Event(eventName, withoutReservedParams(params));

/** Typed wrapper for custom GA4 events. Page views use trackGa4PageView separately. */
export const trackEvent = (
  event: AnalyticsEventName,
  params: AnalyticsEventParams = {},
): void => tracker.trackGa4Event(event, withoutReservedParams(params));
