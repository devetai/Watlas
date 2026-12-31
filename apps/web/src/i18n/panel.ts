import { type Texts, counted, formatNumber } from "./locale";

/** The search panel. A file of its own, so that these words reach the browser with the panel and not with every page. */
const panelVi = {
  placeholder: "Công việc, công cụ…", hint: "Gõ không dấu cũng tìm được.", clear: "Xóa", close: "Đóng", fields: "Duyệt theo lĩnh vực", move: "chọn", open: "mở", size: (n: number) => `${formatNumber("vi", n)} workflow`,
  unfinished: "Đang làm dở", kinds: { workflow: "Workflow", collection: "Bộ sưu tập", guide: "Hướng dẫn" },
  none: (query: string) => `Không có kết quả cho “${query}”`, tip: "Thử từ ngắn hơn, hoặc duyệt theo lĩnh vực.",
  failedTitle: "Không tải được bộ tìm kiếm", failed: "Bạn vẫn có thể duyệt theo lĩnh vực.",
};
const panelEn: typeof panelVi = {
  placeholder: "A task or a tool…", hint: "One or two words are enough.", clear: "Clear", close: "Close", fields: "Browse by area", move: "select", open: "open", size: n => counted(n, "workflow"),
  unfinished: "Unfinished", kinds: { workflow: "Workflows", collection: "Collections", guide: "Guides" },
  none: query => `No results for “${query}”`, tip: "Try a shorter word, or browse by area.",
  failedTitle: "The search did not load", failed: "You can still browse by area.",
};
export const panelTexts: Texts<typeof panelVi> = { vi: panelVi, en: panelEn };
