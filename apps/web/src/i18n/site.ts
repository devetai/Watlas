import { type Locale, type Texts, localeInfo } from "./locale";

/** The header. Its script holds them, so they do not stand a second time in the HTML of every page. */
const headerVi = {
  skip: "Đến nội dung chính", home: "Watlas – Trang chủ", navigation: "Điều hướng chính", search: "Tìm kiếm", menu: "Menu",
  explore: "Khám phá", collections: "Bộ sưu tập", guides: "Hướng dẫn", about: "Giới thiệu", saved: "Workflow của tôi",
};
const headerEn: typeof headerVi = {
  skip: "Skip to main content", home: "Watlas – Home", navigation: "Main navigation", search: "Search", menu: "Menu",
  explore: "Explore", collections: "Collections", guides: "Guides", about: "About", saved: "My workflows",
};
export const headerTexts: Texts<typeof headerVi> = { vi: headerVi, en: headerEn };

const vi = { footer: "Cuối trang", source: "Mã nguồn trên GitHub" };
const en: typeof vi = { footer: "Footer", source: "Source code on GitHub" };
export const siteTexts: Texts<typeof vi> = { vi, en };

/** The link to another language speaks that language. `library`: the page itself has no counterpart there. */
export const languageNames: Record<Locale, { name: string; library: string }> = {
  vi: { name: localeInfo.vi.name, library: "Thư viện tiếng Việt" },
  en: { name: localeInfo.en.name, library: "English library" },
};
