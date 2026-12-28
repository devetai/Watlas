import type { Texts } from "../i18n/locale";

/**
 * Passages that LICENSE leaves out, named on the page that shows them. Remove an entry together
 * with its correction and its line in both LICENSE files (docs/community/IP_AUDIT.md).
 */
export const LICENSE_EXCEPTIONS: Readonly<Record<string, Texts<string>>> = {
  "lcp-improvement": { vi: "đoạn mã đo LCP ở bước “Đo 5 lần và tách bốn giai đoạn”", en: "the LCP measuring script in the step that splits the four phases" },
  "service-slo-alerts": { vi: "khối quy tắc cảnh báo ở bước “Viết cảnh báo tốc độ tiêu hao”", en: "the block of alert rules in the step about burn rate alerts" },
  "pii-redaction-filter": { vi: "các số điện thoại mẫu", en: "the sample phone numbers" }
};
