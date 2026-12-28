import type { Texts } from "./locale";

const vi = {
  theme: "Giao diện", system: "Hệ thống", light: "Sáng", dark: "Tối",
  save: "Lưu workflow", unsave: "Bỏ lưu workflow", saved: "Đã lưu", manage: "Quản lý danh sách đã lưu",
  copyLink: "Sao chép liên kết", copied: "Đã sao chép", copyFailed: "Hãy tự sao chép địa chỉ này:", address: "Địa chỉ trang",
};
const en: typeof vi = {
  theme: "Theme", system: "System", light: "Light", dark: "Dark",
  save: "Save workflow", unsave: "Remove from saved list", saved: "Saved", manage: "Manage your saved list",
  copyLink: "Copy link", copied: "Copied", copyFailed: "Copy this address yourself:", address: "Page address",
};
export const controlTexts: Texts<typeof vi> = { vi, en };
