import { describe, expect, it } from "vitest";
import { createRobots, createSitemap, pageMetadata, readReleaseSettings } from "../release-site";

describe("release SEO policy", () => {
  it("keeps preview artifacts private even when an origin was provided", () => {
    const settings = readReleaseSettings({ WATLAS_SITE_URL: "https://example.com" });
    expect(pageMetadata(settings, "/")).toEqual({ robots: "noindex,nofollow", canonical: null });
    expect(createRobots(settings)).toContain("Disallow: /");
    expect(createSitemap(settings, ["/", "/vi/explore/"])).not.toContain("<loc>");
  });

  it("requires explicit valid origin and indexing flag", () => {
    for (const url of [
      undefined, "http://example.com", "https://example.com/foo", "https://example.com?debug=1",
      "https://example.com#preview", "https://user:pw@example.com", " https://example.com",
      "https://example.com?", "https://example.com/#", "https://a&b.test", 'https://a"b.test',
      "https://a'b.test", "https://-bad.test", "https://bad-.test", "https://bad..test",
      "https://example.com:4321", "https://127.0.0.1", "https://[::1]", "https://localhost"
    ]) {
      expect(() => readReleaseSettings({ WATLAS_PUBLIC_INDEXING: "1", WATLAS_SITE_URL: url })).toThrow();
    }
    expect(() => readReleaseSettings({ WATLAS_PUBLIC_INDEXING: "true" })).toThrow();
  });

  it("emits canonical root-path-only URLs and excludes dashboard and error page", () => {
    const settings = readReleaseSettings({ WATLAS_PUBLIC_INDEXING: "1", WATLAS_SITE_URL: "https://example.com/" });
    expect(pageMetadata(settings, "/")).toEqual({ robots: "index,follow", canonical: "https://example.com/" });
    expect(pageMetadata(settings, "/vi/my-workflows/")).toEqual({ robots: "noindex,follow", canonical: null });
    for (const invalid of ["//external.example/", "https://external.example/", "/vi/explore/?q=1", "/vi/../"]) {
      expect(() => pageMetadata(settings, invalid)).toThrow("Invalid static page pathname");
    }
    const sitemap = createSitemap(settings, ["/", "/vi/explore/", "/vi/explore", "/", "/vi/my-workflows/", "/404/", "/404.html"]);
    expect(sitemap.match(/<loc>/g)).toHaveLength(2);
    expect(sitemap).toContain("<loc>https://example.com/vi/explore/</loc>");
    expect(sitemap).not.toContain("my-workflows");
    expect(sitemap).not.toContain("/404/");
    expect(createRobots(settings)).toEqual("User-agent: *\nAllow: /\nSitemap: https://example.com/sitemap.xml\n");
  });
});
