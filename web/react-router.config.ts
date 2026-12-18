import type { Config } from "@react-router/dev/config";
import { vercelPreset } from "@vercel/react-router/vite";

import { prerenderPaths } from "./src/application/routes";

/**
 * The public pages are prerendered; the blog and sitemap are rendered on
 * request (CDN-cached), so a new post is live without a redeploy. Every
 * other path (login, dashboard, stories) gets the SPA fallback.
 */
export default {
  appDirectory: "app",
  buildDirectory: "build",
  ssr: true,
  presets: [vercelPreset()],
  prerender: () => prerenderPaths.filter((path) => !/\/blog$/.test(path)),
} satisfies Config;
