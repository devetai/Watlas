import { describe, expect, it } from "vitest";
import { REDIRECTS } from "../redirects";
import policy from "../release-policy.json";
import { alternatesOf, createRobots, createSitemap, pageMetadata, readReleaseSettings, robotsHeader, socialImage } from "../release-site";

describe("release SEO policy", () => {
  it("keeps preview artifacts private even when an origin was provided", () => {
    const settings = readReleaseSettings({ WATLAS_SITE_URL: "https://example.com" }, { publicIndexing: false, origin: "https://example.com" });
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

  // Approved by the owner on 28 December 2026. Changing this again is the owner's decision too:
  // docs/development/OPEN_DECISIONS.md, and the way back in SEARCH_LAUNCH.md.
  it("announces only the languages in which a page exists", () => {
    expect(alternatesOf("/vi/explore/", [])).toEqual([]);
    expect(alternatesOf("/en/", ["/"])).toEqual([{ lang: "vi", path: "/" }, { lang: "en", path: "/en/" }, { lang: "x-default", path: "/" }]);
    const settings = readReleaseSettings({ WATLAS_PUBLIC_INDEXING: "1", WATLAS_SITE_URL: "https://example.com/" });
    expect(createSitemap(settings, ["/", "/vi/workflows/a/"])).not.toContain("xhtml");
    const sitemap = createSitemap(settings, ["/", "/vi/workflows/a/", "/vi/workflows/b/", "/vi/my-workflows/", "/en/", "/en/workflows/a/", "/en/my-workflows/"]);
    const line = (path: string) => sitemap.split("\n").find(text => text.includes(`<loc>https://example.com${path}</loc>`));
    // Both versions name each other and themselves, as search engines require.
    const links = (path: string) => line(path)?.replace(/<loc>.*<\/loc>/, "");
    expect(links("/en/workflows/a/")).toBe(links("/vi/workflows/a/"));
    expect(links("/vi/workflows/a/")).toContain('<xhtml:link rel="alternate" hreflang="en" href="https://example.com/en/workflows/a/"/><xhtml:link rel="alternate" hreflang="x-default" href="https://example.com/vi/workflows/a/"/>');
    expect(line("/vi/workflows/b/")).not.toContain("xhtml");
    expect(sitemap).not.toContain("my-workflows");
    expect(pageMetadata(settings, "/en/my-workflows/")).toEqual({ robots: "noindex,follow", canonical: null });
    expect(pageMetadata(settings, "/en/workflows/a/").canonical).toBe("https://example.com/en/workflows/a/");
  });

  it("is committed as indexed", () => {
    expect(policy).toEqual({ publicIndexing: true, origin: "https://watlas.devet.dev" });
    expect(readReleaseSettings({})).toEqual({ publicIndexing: true, origin: "https://watlas.devet.dev" });
  });

  it("turns on by the committed policy alone, and never for a preview deployment", () => {
    const approved = { publicIndexing: true, origin: "https://example.com" };
    const indexed = { publicIndexing: true, origin: "https://example.com" };
    const closed = { publicIndexing: false, origin: null };
    expect(readReleaseSettings({}, approved)).toEqual(indexed);
    expect(readReleaseSettings({ WATLAS_PUBLIC_INDEXING: "", VERCEL_ENV: "production" }, approved)).toEqual(indexed);
    expect(readReleaseSettings({ VERCEL_ENV: "preview" }, approved)).toEqual(closed);
    expect(readReleaseSettings({ VERCEL: "1" }, approved)).toEqual(closed);
    expect(readReleaseSettings({ WATLAS_PUBLIC_INDEXING: "0" }, approved)).toEqual(closed);
    expect(() => readReleaseSettings({}, { publicIndexing: true, origin: "http://example.com" })).toThrow();
  });

  it("cannot be opened by a setting at the host", () => {
    for (const host of [{ VERCEL: "1" }, { VERCEL_ENV: "production" }, { VERCEL: "1", VERCEL_ENV: "preview" }]) {
      expect(() => readReleaseSettings({ ...host, WATLAS_PUBLIC_INDEXING: "1", WATLAS_SITE_URL: "https://example.com" })).toThrow(/local rehearsals/);
    }
  });

  it("sends a robots header that agrees with the page and keeps data out of an indexed site", () => {
    const closed = readReleaseSettings({ WATLAS_PUBLIC_INDEXING: "0" });
    const open = readReleaseSettings({ WATLAS_PUBLIC_INDEXING: "1", WATLAS_SITE_URL: "https://example.com" });
    for (const file of [undefined, "index.html", "404.html", "robots.txt", "vi/data/catalog.json", "social/ai.png"]) {
      expect(robotsHeader(closed, file)).toBe("noindex, nofollow");
    }
    for (const file of [undefined, "404.html", "vi/my-workflows/index.html", "vi/data/catalog.json", "third-party-notices.txt"]) expect(robotsHeader(open, file)).toBe("noindex");
    for (const file of ["index.html", "vi/workflows/rag-design/index.html", "robots.txt", "sitemap.xml", "social/ai.png"]) expect(robotsHeader(open, file)).toBeNull();
  });

  it("gives shared links an absolute image of the site they lead to", () => {
    expect(socialImage({ publicIndexing: false, origin: null }, "ai")).toBe("https://watlas.devet.dev/social/ai.png");
    expect(socialImage({ publicIndexing: true, origin: "https://example.com" }, "ai")).toBe("https://example.com/social/ai.png");
  });

  it("redirects in one step", () => {
    for (const target of Object.values(REDIRECTS)) expect(REDIRECTS[target]).toBeUndefined();
  });
});
