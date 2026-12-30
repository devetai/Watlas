import { type Texts, counted, formatNumber } from "./locale";

const vi = {
  empty: "Chưa có workflow phù hợp.", all: "Tất cả", form: "Bộ lọc workflow", query: "Từ khóa", placeholder: "Tìm workflow…",
  filters: (chosen: number) => chosen ? `Bộ lọc (${chosen})` : "Bộ lọc", show: (n: number) => `Xem ${formatNumber("vi", n)} workflow`,
  sort: "Sắp xếp", library: "Thứ tự thư viện", best: "Phù hợp nhất", up: "tăng dần", down: "giảm dần",
  heads: { title: "Workflow", topic: "Chủ đề", difficulty: "Độ khó", minutes: "Thời lượng", save: "Lưu" },
  facets: { domain: "Lĩnh vực", topic: "Chủ đề", difficulty: "Độ khó", intent: "Mục đích", duration: "Thời lượng", tool: "Công cụ" },
  domains: "Duyệt theo lĩnh vực", keyword: (q: string) => `Từ khóa: “${q}”`, clear: "Xóa bộ lọc", results: "Workflow phù hợp", remove: (filter: string) => `Bỏ lọc ${filter}`,
  failed: "Không tải được dữ liệu để lọc. Hãy thử lại hoặc xóa bộ lọc để tiếp tục duyệt.", retry: "Thử lại", reload: "Tải lại trang",
  loading: "Đang tải kết quả…", count: (n: number) => `${formatNumber("vi", n)} workflow`,
  none: "Không có workflow phù hợp với bộ lọc.", without: (n: number) => `${formatNumber("vi", n)} workflow nếu bỏ:`, showAll: "Xem tất cả workflow",
  pages: "Trang kết quả", previous: "Trang trước", next: "Trang sau", position: (page: number, total: number) => `Trang ${page}/${total}`,
};
const en: typeof vi = {
  empty: "No matching workflows yet.", all: "All", form: "Workflow filters", query: "Keyword", placeholder: "Find a workflow…",
  filters: chosen => chosen ? `Filters (${chosen})` : "Filters", show: n => `Show ${counted(n, "workflow")}`,
  sort: "Sort by", library: "Library order", best: "Best match", up: "ascending", down: "descending",
  heads: { title: "Workflow", topic: "Topic", difficulty: "Difficulty", minutes: "Duration", save: "Save" },
  facets: { domain: "Area", topic: "Topic", difficulty: "Difficulty", intent: "Goal", duration: "Duration", tool: "Tool" },
  domains: "Browse by area", keyword: q => `Keyword: “${q}”`, clear: "Clear filters", results: "Matching workflows", remove: filter => `Remove filter “${filter}”`,
  failed: "The data for the filters did not load. Try again, or clear the filters to keep browsing.", retry: "Try again", reload: "Reload the page",
  loading: "Loading results…", count: n => counted(n, "workflow"),
  none: "No workflows match these filters.", without: n => `${counted(n, "workflow")} without:`, showAll: "Show all workflows",
  pages: "Result pages", previous: "Previous page", next: "Next page", position: (page, total) => `Page ${page} of ${total}`,
};
export const exploreTexts: Texts<typeof vi> = { vi, en };
