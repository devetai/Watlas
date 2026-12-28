import { type Texts, counted, formatNumber } from "./locale";

const vi = {
  anchor: "tim-kiem", kinds: { workflow: "Workflow", collection: "Bộ sưu tập", guide: "Hướng dẫn" },
  resumeAny: "Tiếp tục workflow đang làm", resume: (title?: string) => `Tiếp tục: ${title ?? "workflow gần nhất"}`, unfinished: (n: number) => `${formatNumber("vi", n)} workflow đang làm`,
  count: (n: number, q: string) => `${formatNumber("vi", n)} kết quả cho “${q}”`, region: "Tìm kiếm thư viện", label: "Tìm kiếm toàn bộ Watlas",
  placeholder: "Ví dụ: AI coding, viết blog…", submit: "Tìm kiếm", searching: "Đang tìm kiếm", results: "Kết quả tìm kiếm", clear: "Xóa tìm kiếm",
  loading: "Đang tải chỉ mục tìm kiếm…", failed: "Không tải được chỉ mục tìm kiếm. Bạn vẫn có thể duyệt thư viện bên dưới.", retry: "Thử lại", reload: "Tải lại trang",
  filter: "Lọc workflow theo từ khóa này", none: "Không tìm thấy nội dung phù hợp. Thử từ khóa ngắn hơn, hoặc duyệt theo lĩnh vực:",
  showAll: (n: number) => `Xem cả ${formatNumber("vi", n)} kết quả`,
};
const en: typeof vi = {
  anchor: "search", kinds: { workflow: "Workflow", collection: "Collection", guide: "Guide" },
  resumeAny: "Continue your unfinished workflows", resume: title => `Continue: ${title ?? "your latest workflow"}`, unfinished: n => `${counted(n, "workflow")} in progress`,
  count: (n, q) => `${counted(n, "result")} for “${q}”`, region: "Search the library", label: "Search all of Watlas",
  placeholder: "For example: AI coding, technical blog…", submit: "Search", searching: "Searching", results: "Search results", clear: "Clear search",
  loading: "Loading the search index…", failed: "The search index did not load. You can still browse the library below.", retry: "Try again", reload: "Reload the page",
  filter: "Filter workflows by this keyword", none: "Nothing found. Try a shorter keyword, or browse by area:",
  showAll: n => `Show all ${counted(n, "result")}`,
};
export const searchTexts: Texts<typeof vi> = { vi, en };
