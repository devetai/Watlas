import type { Texts } from "./locale";

// Texts of the pages of collections and guides that pages.ts does not hold. Static: they never reach the browser as script.
const vi = {
  collection: {
    /** Followed by the name of that workflow. */
    start: "Bắt đầu từ workflow 1", total: "Tổng thời lượng", inside: "Đọc thêm trong bộ này",
    free: "Không cần theo thứ tự. Mở đúng workflow của việc đang làm.",
  },
  guide: {
    contents: "Trong bài này", other: "Hướng dẫn khác", previous: "Bài trước", next: "Bài tiếp theo",
    /** What each sign of a route means. */
    signs: { start: "Bắt đầu", action: "Việc phải làm", decision: "Chỗ phải chọn", checkpoint: "Điểm kiểm tra", end: "Hoàn thành" },
    sample: (title: string) => `Đường đi của “${title}”`,
  },
};
const en: typeof vi = {
  collection: {
    start: "Start with workflow 1", total: "Total time", inside: "Read more in this collection",
    free: "No fixed order. Open the workflow that fits the task you have now.",
  },
  guide: {
    contents: "In this guide", other: "Other guides", previous: "Previous guide", next: "Next guide",
    signs: { start: "Start", action: "Something to do", decision: "You choose", checkpoint: "You check", end: "Done" },
    sample: title => `The route of “${title}”`,
  },
};
export const editorialTexts: Texts<typeof vi> = { vi, en };
