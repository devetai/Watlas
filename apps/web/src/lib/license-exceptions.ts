/**
 * Passages that LICENSE leaves out, named on the page that shows them. Remove an entry together
 * with its correction and its line in both LICENSE files (docs/community/IP_AUDIT.md).
 */
export const LICENSE_EXCEPTIONS: Readonly<Record<string, string>> = {
  "lcp-improvement": "đoạn mã đo LCP ở bước “Đo 5 lần và tách bốn giai đoạn”",
  "service-slo-alerts": "khối quy tắc cảnh báo ở bước “Viết cảnh báo tốc độ tiêu hao”",
  "pii-redaction-filter": "các số điện thoại mẫu"
};
