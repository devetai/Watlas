import type { Texts } from "./locale";

// What a reader is told about the data in the browser. The data itself holds no language: it is stored
// under the stable ID of the workflow.
const vi = {
  damaged: "Tiến độ đã lưu bị lỗi hoặc không tương thích. Hãy xác nhận trước khi thay thế.",
  outdated: "Workflow đã được cập nhật nên tiến độ cũ không còn khớp. Dữ liệu cũ được giữ nguyên cho đến khi bạn đặt lại.",
  newer: "Tiến độ này được lưu bằng bản workflow mới hơn bản đang mở, nên chưa dùng được. Dữ liệu được giữ nguyên và có thể dùng lại sau; chỉ đặt lại nếu bạn muốn làm lại từ đầu.",
  unreadable: "Không thể đọc bộ nhớ trình duyệt. Tiến độ chỉ được giữ trong phiên này.",
  notSaved: "Trình duyệt không lưu được tiến độ mới. Bạn vẫn có thể làm tiếp, nhưng phần chưa lưu sẽ mất khi tải lại hoặc rời trang.",
  listUnavailable: "Không thể đọc danh sách đã lưu từ trình duyệt.",
  listInvalid: "Danh sách đã lưu bị lỗi hoặc không tương thích. Dữ liệu cũ được giữ nguyên.",
  listNotSaved: "Không thể cập nhật danh sách đã lưu. Dữ liệu trước đó được giữ nguyên.",
  invalidId: "Mã workflow không hợp lệ.", listFull: "Danh sách đã lưu đã đạt giới hạn.",
  listChanged: "Danh sách đã thay đổi hoặc không thể đọc. Không đặt lại dữ liệu.",
};
const en: typeof vi = {
  damaged: "Your saved progress is damaged or incompatible. It will not be replaced unless you confirm.",
  outdated: "This workflow has changed, so your earlier progress no longer fits. It stays as it is until you reset it.",
  newer: "This progress was saved with a newer version of the workflow than the one on this page, so it cannot be used yet. It is kept and may work again later. Reset it only if you want to start over.",
  unreadable: "This browser's storage could not be read. Your progress is kept for this visit only.",
  notSaved: "Your browser could not save the latest progress. You can keep going, but anything unsaved will be lost when you reload or leave the page.",
  listUnavailable: "Your saved list could not be read from this browser.",
  listInvalid: "Your saved list is damaged or incompatible. The old data is kept as it is.",
  listNotSaved: "Your saved list could not be updated. The previous data is kept.",
  invalidId: "Invalid workflow ID.", listFull: "Your saved list is full.",
  listChanged: "The list has changed or cannot be read. Nothing was reset.",
};
export const storageTexts: Texts<typeof vi> = { vi, en };
