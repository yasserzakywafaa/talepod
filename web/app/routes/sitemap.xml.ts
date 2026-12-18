import {
  SITEMAP_CACHE_CONTROL,
  blogPostPath,
  buildSitemapXml,
  fetchBlogPosts,
  type SitemapEntry,
} from "@yasserzakywafaa/client-core/web/framework";
import {
  resolveAppUrl,
  resolveBlogBuildApi,
} from "src/application/shared/buildEnv";
import { sitemapPaths } from "src/application/routes";

/**
 * /sitemap.xml: the public pages and every published post. Rendered on
 * request and cached at the CDN for up to an hour, so a new post shows up
 * without a redeploy. Not cached when the blog API couldn't be reached, so
 * it never sticks without posts.
 */
export async function loader() {
  const origin = resolveAppUrl(import.meta.env).replace(/\/$/, "");
  const { posts, ok } = await fetchBlogPosts(
    resolveBlogBuildApi(import.meta.env),
    { maxAgeMs: 60_000 },
  );
  const entries: SitemapEntry[] = [
    // Locale homes (/en, /de, ...) first in priority, as before.
    ...sitemapPaths.map((path) => ({
      path,
      priority: /^\/[a-z]{2}$/.test(path) ? "1.0" : "0.7",
    })),
    // Posts exist in one language each: no hreflang alternates.
    ...posts.map((post) => ({
      path: blogPostPath(post),
      priority: "0.6",
      lastmod: post.updatedAt,
    })),
  ];
  return new Response(buildSitemapXml(origin, entries), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": ok ? SITEMAP_CACHE_CONTROL : "no-store",
    },
  });
}
