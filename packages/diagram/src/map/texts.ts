/** Words of the map, per language of the page. */
import type { LineState, StepKind } from "@watlas/design-system/cartography/graph";

export type MapText = {
  map: string;
  zoomIn: string;
  zoomOut: string;
  fit: string;
  available: string;
  kinds: Record<StepKind, string>;
  here: string;
  begin: string;
  done: string;
  skipped: string;
  branch(name: string): string;
  from(choice: string): string;
  straight(to: string): string;
  next(to: string): string;
  key: string;
  lines: Record<Exclude<LineState, "unavailable">, string>;
};

const vi: MapText = {
  map: "Sơ đồ các bước và nhánh",
  zoomIn: "Phóng to",
  zoomOut: "Thu nhỏ",
  fit: "Vừa khung",
  available: "Có thể xem",
  kinds: { start: "Bắt đầu", action: "Thực hiện", decision: "Quyết định", checkpoint: "Điểm kiểm tra", end: "Kết thúc" },
  here: "bạn đang ở đây",
  begin: "bắt đầu từ đây",
  done: "đã xong",
  skipped: "không đi",
  branch: name => `nhánh “${name}”`,
  from: choice => `từ “${choice}”`,
  straight: to => `đi thẳng đến “${to}”`,
  next: to => `tiếp theo: ${to}`,
  key: "Cách đọc sơ đồ",
  lines: { done: "đã đi", next: "đoạn kế tiếp", ahead: "còn ở phía trước", alternative: "nhánh không chọn" },
};
const en: MapText = {
  map: "Map of steps and branches",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  fit: "Fit to view",
  available: "Available",
  kinds: { start: "Start", action: "Action", decision: "Decision", checkpoint: "Checkpoint", end: "End" },
  here: "you are here",
  begin: "begin here",
  done: "done",
  skipped: "not taken",
  branch: name => `branch “${name}”`,
  from: choice => `from “${choice}”`,
  straight: to => `goes straight to “${to}”`,
  next: to => `next: ${to}`,
  key: "How to read the map",
  lines: { done: "walked", next: "the next piece", ahead: "still ahead", alternative: "branch not chosen" },
};

export const mapTexts = { vi, en };
