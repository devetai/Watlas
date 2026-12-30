import { type Locale, type Texts, localeInfo } from "./locale";

/** Header and footer. Only the texts of the page's own language go into its HTML. */
const vi = { menu: "Menu", footer: "Cuối trang", source: "Mã nguồn trên GitHub" };
const en: typeof vi = { menu: "Menu", footer: "Footer", source: "Source code on GitHub" };
export const siteTexts: Texts<typeof vi> = { vi, en };

/** The link to another language speaks that language. `library`: the page itself has no counterpart there. */
export const languageNames: Record<Locale, { name: string; library: string }> = {
  vi: { name: localeInfo.vi.name, library: "Thư viện tiếng Việt" },
  en: { name: localeInfo.en.name, library: "English library" },
};

/** The search panel. These reach the browser with the panel. */
const panelVi = {
  placeholder: "Công việc, công cụ…", hint: "Gõ không dấu cũng tìm được.", clear: "Xóa", close: "Đóng", fields: "Duyệt theo lĩnh vực", move: "chọn", open: "mở",
  unfinished: "Đang làm dở", kinds: { workflow: "Workflow", collection: "Bộ sưu tập", guide: "Hướng dẫn" },
  none: (query: string) => `Không có kết quả cho “${query}”`, tip: "Thử từ ngắn hơn, hoặc duyệt theo lĩnh vực.",
  failedTitle: "Không tải được bộ tìm kiếm", failed: "Bạn vẫn có thể duyệt theo lĩnh vực.",
};
const panelEn: typeof panelVi = {
  placeholder: "A task or a tool…", hint: "One or two words are enough.", clear: "Clear", close: "Close", fields: "Browse by area", move: "select", open: "open",
  unfinished: "Unfinished", kinds: { workflow: "Workflows", collection: "Collections", guide: "Guides" },
  none: query => `No results for “${query}”`, tip: "Try a shorter word, or browse by area.",
  failedTitle: "The search did not load", failed: "You can still browse by area.",
};
export const panelTexts: Texts<typeof panelVi> = { vi: panelVi, en: panelEn };
