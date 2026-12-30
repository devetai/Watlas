import { describe, expect, it } from "vitest";
import { LOCALES } from "../../i18n/locale";
import { languageLinks, localePages } from "../../site-pages";
import { packFrame, readFrame } from "./frame";

const fields = [{ id: "ai", label: "AI", count: 40 }, { id: "content-creation", label: "Content Creation", count: 1 }] as const;
const read = (path: string, exact?: boolean) => readFrame(packFrame({ path, exact, fields }));

describe("what the header is told", () => {
  it("is one short text without a sign that HTML writes longer", () => {
    expect(packFrame({ path: "/vi/explore/ai/", exact: true, fields })).toBe("/vi/explore/ai/|1|ai|AI|40|content-creation|Content Creation|1");
    expect(() => packFrame({ path: "/", fields: [{ id: "ai", label: "A|I", count: 1 }] })).toThrow();
  });
  it("marks the page and the part it belongs to", () => {
    const { pages, fields: areas, home, saved } = read("/vi/explore/ai/", true);
    expect(pages.map(({ href, current }) => [href, current])).toEqual([["/vi/explore/", "location"], ["/vi/collections/", undefined], ["/vi/guides/", undefined], ["/vi/about/", undefined]]);
    expect(areas).toEqual([
      { id: "ai", href: "/vi/explore/ai/", label: "AI", count: 40, current: true },
      { id: "content-creation", href: "/vi/explore/content-creation/", label: "Content Creation", count: 1, current: undefined },
    ]);
    expect([home.current, saved.current]).toEqual([undefined, undefined]);
    expect(read("/en/", true).home).toEqual({ href: "/en/", label: "Watlas – Home", current: true });
    expect(read("/en/my-workflows/", true).saved.current).toBe("page");
  });
  it("leads to the other language as the list of pages says, for every page", () => {
    for (const locale of LOCALES) for (const path of [...localePages(locale), `/${locale}/explore/page/2/`]) {
      const [link] = languageLinks(path);
      const { language } = read(path, link?.exact);
      expect([language?.lang, language?.href, language?.name, language?.label === undefined], path).toEqual([link?.locale, link?.href, link?.name, link?.exact]);
    }
  });
  it("has no link to another language where none is named", () => {
    expect(read("/404/").language).toBeUndefined();
  });
});
