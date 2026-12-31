import { type Texts, counted } from "./locale";

/** Words of the first view of a workflow page. What it shares with the workspace stands in workspace.ts. */
const vi = {
  steps: (from: number, to: number) => to > from ? `${from}–${to} bước` : `${from} bước`,
  length: "Độ dài", tools: "Công cụ", check: "Kiểm tra tiến độ",
  at: (step: string) => `Bạn đang ở bước “${step}”`, done: "Bạn đã hoàn thành workflow này.",
  ways: (n: number) => n > 1 ? `một điểm chọn, ${n} nhánh` : "không rẽ nhánh",
  asks: (n: number) => `Giữa đường bạn chọn một trong ${n} nhánh:`,
  required: "Mọi mục trong các checklist dưới đây đều bắt buộc.", if: "Nếu", branch: (option: string) => `Nhánh “${option}”`,
};
const en: typeof vi = {
  steps: (from, to) => to > from ? `${from}–${counted(to, "step")}` : counted(from, "step"),
  length: "Length", tools: "Tools", check: "Check your progress",
  at: step => `You are at the step “${step}”`, done: "You have completed this workflow.",
  ways: n => n > 1 ? `one choice, ${n} branches` : "no branches",
  asks: n => `Along the way you choose one of ${n} branches:`,
  required: "Every checklist item below is required.", if: "If", branch: option => `Branch “${option}”`,
};
export const workflowTexts: Texts<typeof vi> = { vi, en };
