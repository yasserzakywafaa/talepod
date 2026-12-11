import dotenv from "dotenv";
import path from "path";

dotenv.config();

const CONFIG = {
  DEV_PORT: process.env.DEV_PORT,
  PROD_PORT: process.env.PROD_PORT,

  // Environment
  NODE_ENV: process.env.NODE_ENV,
  IS_LOCAL: process.env.NODE_ENV === "local",
  IS_DEV: process.env.NODE_ENV === "development",
  IS_PROD: process.env.NODE_ENV === "production",

  LOCAL_CLIENT_URL: process.env.LOCAL_CLIENT_URL,
  LOCAL_SERVER_URL: process.env.LOCAL_SERVER_URL,

  // Public URLs
  PUBLIC_URLS_SERVER_DEV: process.env.PUBLIC_URLS_SERVER_DEV,
  PUBLIC_URLS_SERVER_PROD: process.env.PUBLIC_URLS_SERVER_PROD,
  PUBLIC_URLS_CLIENT_DEV: process.env.PUBLIC_URLS_CLIENT_DEV,
  PUBLIC_URLS_CLIENT_PROD: process.env.PUBLIC_URLS_CLIENT_PROD,

  // Paths
  FRONTEND_DEV_PATH: path.resolve("../web/public"),
  FRONTEND_BUILD_PATH: path.resolve("../web/dist"),
  SERVE_STATIC_CONTENT: process.env.SERVE_STATIC_CONTENT,
  // Assets
  SERVER_TEXT_TO_SPEECH_PATH: "assets/audio",
  SERVER_TEXT_TO_SPEECH_ABSOLUTE_PATH: path.resolve("./assets/audio"),
  SERVER_IMAGES_PATH: "assets/images",
  SERVER_IMAGES_ABSOLUTE_PATH: path.resolve("./assets/images"),
  SERVER_PDFS_PATH: "assets/pdfs",
  SERVER_PDFS_ABSOLUTE_PATH: path.resolve("./assets/pdfs"),

  // GitLab
  GITLAB: {
    GITLAB_PROJECT_ID: process.env.GITLAB_PROJECT_ID,
    GITLAB_ACCESS_TOKEN: process.env.GITLAB_ACCESS_TOKEN,
    FILE_URL: (projectId: string, filePath: string, branch: string) =>
      `https://gitlab.com/api/v4/projects/${projectId}/repository/files/${encodeURIComponent(
        filePath,
      )}/raw?ref=${branch}`,
    UPDATE_URL: (projectId: string) =>
      `https://gitlab.com/api/v4/projects/${projectId}/repository/commits`,
  },

  // Google Service Account
  GOOGLE_TYPE: process.env.GOOGLE_TYPE,
  GOOGLE_PROJECT_ID: process.env.GOOGLE_PROJECT_ID,
  GOOGLE_PRIVATE_KEY_ID: process.env.GOOGLE_PRIVATE_KEY_ID,
  GOOGLE_PRIVATE_KEY: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n"), // Fix newline formatting,
  GOOGLE_CLIENT_EMAIL: process.env.GOOGLE_CLIENT_EMAIL,
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  GOOGLE_AUTH_URI: process.env.GOOGLE_AUTH_URI,
  GOOGLE_TOKEN_URI: process.env.GOOGLE_TOKEN_URI,
  GOOGLE_AUTH_PROVIDER_CERT_URL: process.env.GOOGLE_AUTH_PROVIDER_CERT_URL,
  GOOGLE_CLIENT_CERT_URL: process.env.GOOGLE_CLIENT_CERT_URL,
  GOOGLE_UNIVERSE_DOMAIN: process.env.GOOGLE_UNIVERSE_DOMAIN,

  // // APIs keys for AI

  // OpenRouter (primary AI provider)
  OPENROUTER_API_KEY:
    process.env.NODE_ENV === "development"
      ? process.env.OPENROUTER_API_KEY_DEV
      : process.env.OPENROUTER_API_KEY_PROD,
  OPENROUTER_MODEL_NAME: "",
  OPENROUTER_DEFAULT_MODEL_NAME: "openai/gpt-5-mini",
  OPENROUTER_WEB_BROWSE_MODEL:
    process.env.OPENROUTER_WEB_BROWSE_MODEL || "openai/gpt-5-mini:online",
  OPENROUTER_TTS_MODEL:
    process.env.OPENROUTER_TTS_MODEL || "openai/gpt-4o-mini-tts-2025-12-15",
  OPENROUTER_IMAGES_MODEL: "x-ai/grok-imagine-image-quality",
  OPENROUTER_IMAGES_REF_MODEL:
    process.env.OPENROUTER_IMAGES_REF_MODEL || "google/gemini-2.5-flash-image",

  AI_MAX_TOKENS: {
    DEFAULT: 4000,
    // Long stories are now word-targeted (~1.2k–1.8k words). Give the model
    // ample output headroom — esp. for token-dense languages like Arabic.
    STORY: 8000,
  },

  // Database
  MONGODB_URI: process.env.MONGODB_URI,
  MONGODB_URI_DEV: process.env.MONGODB_URI_DEV,
  MONGODB_URI_PROD: process.env.MONGODB_URI_PROD,

  // Hosting
  // One bucket per product (e.g. swisslii-talepod). The legacy per-env bucket
  // names below are only used when HOST_AWS_S3_BUCKET_NAME is unset.
  HOST_AWS_S3_BUCKET_NAME: process.env.HOST_AWS_S3_BUCKET_NAME,
  HOST_AWS_S3_BUCKET_NAME_DEV: process.env.HOST_AWS_S3_BUCKET_NAME_DEV,
  HOST_AWS_S3_BUCKET_NAME_PROD: process.env.HOST_AWS_S3_BUCKET_NAME_PROD,
  // Env folder inside the bucket (e.g. talepod/talepod-dev). When unset, keys
  // keep the legacy assets/<audio|images|pdfs>/ layout.
  HOST_AWS_S3_KEY_PREFIX_DEV: process.env.HOST_AWS_S3_KEY_PREFIX_DEV,
  HOST_AWS_S3_KEY_PREFIX_PROD: process.env.HOST_AWS_S3_KEY_PREFIX_PROD,
  HOST_AWS_ACCESS_KEY: process.env.HOST_AWS_ACCESS_KEY,
  HOST_AWS_SECRET_KEY: process.env.HOST_AWS_SECRET_KEY,
  HOST_AWS_REGION: process.env.HOST_AWS_REGION || "eu-central-1",

  // Email Service
  SMTP: process.env.SMTP,
  SMTP_PORT: process.env.SMTP_PORT,
  EMAIL: process.env.EMAIL,

  // Contact form anti-spam (Cloudflare Turnstile secret; the site key is REACT_APP_TURNSTILE_SITE_KEY on the web app)
  TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY ?? "",
  CONTACT_RATE_LIMIT_MAX: Number(process.env.CONTACT_RATE_LIMIT_MAX) || 5,
  CONTACT_RATE_LIMIT_WINDOW_MS: Number(process.env.CONTACT_RATE_LIMIT_WINDOW_MS) || 10 * 60_000,
  PASSWORD: process.env.PASSWORD,

  // Analytics
  GOOGLE_ANALYTICS_MEASUREMENT_ID: process.env.GOOGLE_ANALYTICS_MEASUREMENT_ID,
  GOOGLE_ANALYTICS_API_SECRET: process.env.GOOGLE_ANALYTICS_API_SECRET,
  GOOGLE_ANALYTICS_TRACKING_URL: (MEASUREMENT_ID: string, API_SECRET: string) =>
    `https://www.google-analytics.com/mp/collect?measurement_id=${MEASUREMENT_ID}&api_secret=${API_SECRET}`,

  // Stripe [TEST]
  STRIPE_TEST_PUB_KEY: process.env.STRIPE_TEST_PUB_KEY,
  STRIPE_TEST_SECRET_KEY: process.env.STRIPE_TEST_SECRET_KEY,
  STRIPE_TEST_WEBHOOK_SECRET: process.env.STRIPE_TEST_WEBHOOK_SECRET,

  // Stripe [LIVE]
  STRIPE_LIVE_PUB_KEY: process.env.STRIPE_LIVE_PUB_KEY,
  STRIPE_LIVE_SECRET_KEY: process.env.STRIPE_LIVE_SECRET_KEY,
  STRIPE_LIVE_WEBHOOK_SECRET: process.env.STRIPE_LIVE_WEBHOOK_SECRET,

  // Auth
  GOOGLE_OAUTH_CLIENT_ID: process.env.GOOGLE_OAUTH_CLIENT_ID,
  GOOGLE_OAUTH_CLIENT_SECRET: process.env.GOOGLE_OAUTH_CLIENT_SECRET,
  APPLE_TEAM_ID: process.env.APPLE_TEAM_ID,
  APPLE_KEY_ID: process.env.APPLE_KEY_ID,
  APPLE_PRIVATE_KEY: process.env.APPLE_PRIVATE_KEY?.replace(/\\n/g, "\n"), // .p8 contents, newline formatting fixed
  APPLE_BUNDLE_ID: process.env.APPLE_BUNDLE_ID || "com.talepod.app",
  APPLE_SERVICES_ID: process.env.APPLE_SERVICES_ID,
  // Apple sets a native token's `aud` from the entitlement in the binary that
  // presented the sheet, so Expo Go yields `host.exp.Exponent` — an App ID owned
  // by Expo that cannot be added to ours. Accepting it here is the only way to
  // exercise the native flow without a dev build, and is refused in production
  // because any Expo Go user can mint such a token.
  APPLE_DEV_EXTRA_AUDIENCES:
    process.env.NODE_ENV === "production"
      ? []
      : (process.env.APPLE_DEV_EXTRA_AUDIENCES ?? "")
          .split(",")
          .map((audience) => audience.trim())
          .filter(Boolean),
  JWT_SECRET: process.env.JWT_SECRET,
  OAUTH_CALLBACK_URL: (baseURL: string, userId: string, provider: string) =>
    `${baseURL}?authStatus=success&provider=${provider}&userId=${userId}`,
  TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID,
  TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN,
  TWILIO_VERIFY_SERVICE_SID: process.env.TWILIO_VERIFY_SERVICE_SID,
  PHONE_OTP_EXPIRY_SECONDS: Number(process.env.PHONE_OTP_EXPIRY_SECONDS) || 300,
  PHONE_OTP_MAX_ATTEMPTS: Number(process.env.PHONE_OTP_MAX_ATTEMPTS) || 5,
  MOBILE_OAUTH_SCHEME: process.env.MOBILE_OAUTH_SCHEME || "talepod-app",

  // App Constants
  MAX_STORIES_LIMIT_FREE: 4,
  MAX_STORIES_LIMIT_PREMIUM: 50,
  MAX_STORIES_LIMIT_ADVANCED: 999,

  // App Main URL
  APP_URL:
    process.env.LOCAL_CLIENT_URL ||
    (process.env.NODE_ENV === "development"
      ? "https://dev.talepod.com"
      : "https://www.talepod.com"),

  SERVER_URL:
    process.env.LOCAL_SERVER_URL ||
    (process.env.NODE_ENV === "development"
      ? "https://api-dev.talepod.com"
      : "https://api.talepod.com"),
};

export default CONFIG;
