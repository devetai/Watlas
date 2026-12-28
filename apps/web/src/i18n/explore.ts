import { type Texts, counted, formatNumber } from "./locale";

const vi = {
  empty: "Chưa có workflow phù hợp.", all: "Tất cả", form: "Bộ lọc workflow", query: "Từ khóa", placeholder: "Tìm workflow…",
  advanced: (chosen: number) => `Bộ lọc nâng cao${chosen > 0 ? ` (${chosen} đã chọn)` : ""}`,
  facets: { domain: "Lĩnh vực", topic: "Chủ đề", difficulty: "Độ khó", intent: "Mục đích", duration: "Thời lượng", tool: "Công cụ" },
  keyword: (q: string) => `Từ khóa: “${q}”`, apply: "Áp dụng bộ lọc", clear: "Xóa bộ lọc", results: "Workflow phù hợp", remove: (filter: string) => `Bỏ lọc ${filter}`,
  failed: "Không tải được dữ liệu để lọc. Hãy thử lại hoặc xóa bộ lọc để tiếp tục duyệt.", retry: "Thử lại", reload: "Tải lại trang",
  loading: "Đang tải kết quả…", count: (n: number) => `${formatNumber("vi", n)} workflow`,
  none: "Không có workflow phù hợp với bộ lọc. Hãy bỏ bớt điều kiện ở trên hoặc xem lại toàn bộ thư viện.", showAll: "Xem tất cả workflow",
  pages: "Trang kết quả", previous: "Trang trước", next: "Trang sau", position: (page: number, total: number) => `Trang ${page}/${total}`,
};
const en: typeof vi = {
  empty: "No matching workflows yet.", all: "All", form: "Workflow filters", query: "Keyword", placeholder: "Find a workflow…",
  advanced: chosen => `More filters${chosen > 0 ? ` (${chosen} selected)` : ""}`,
  facets: { domain: "Area", topic: "Topic", difficulty: "Difficulty", intent: "Goal", duration: "Duration", tool: "Tool" },
  keyword: q => `Keyword: “${q}”`, apply: "Apply filters", clear: "Clear filters", results: "Matching workflows", remove: filter => `Remove filter “${filter}”`,
  failed: "The data for the filters did not load. Try again, or clear the filters to keep browsing.", retry: "Try again", reload: "Reload the page",
  loading: "Loading results…", count: n => counted(n, "workflow"),
  none: "No workflows match these filters. Remove a filter above, or show all workflows.", showAll: "Show all workflows",
  pages: "Result pages", previous: "Previous page", next: "Next page", position: (page, total) => `Page ${page} of ${total}`,
};
export const exploreTexts: Texts<typeof vi> = { vi, en };
