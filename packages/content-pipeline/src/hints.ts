import { TAXONOMY } from "@watlas/search";
import type { Issue } from "./editorial";

// How to fix each problem, for authors. The guide lists the same rules:
// docs/community/WORKFLOW_AUTHORING.md.
export const HINTS: Readonly<Record<string, string>> = {
  graph: "Sửa workflow.json theo schemas/workflow.v1.schema.json. Mỗi bước nối đúng một đường ra; mỗi lựa chọn của bước quyết định có đúng một đường ra; không có vòng lặp hay bước không tới được.",
  mdx: "Bước chỉ dùng được đoạn văn, tiêu đề ##, danh sách, liên kết, khối mã và Tip, Warning, ExpectedOutput, PromptBlock. Ngoài khối mã, đặt < và { trong dấu `…`. Mỗi contentFile trong workflow.json ứng với đúng một tệp trong vi/.",
  taxonomy: "Sửa mục của workflow trong discovery.json. Chỉ dùng mã có trong schemas/taxonomy.vi.json; relatedIds phải là workflow có thật.",
  decision: "Thêm một bước quyết định mà câu trả lời làm thay đổi việc cần làm tiếp theo.",
  checkpoint: "Thêm một bước checkpoint để người đọc kiểm tra kết quả.",
  "checkpoint-path": "Có nhánh đi tới cuối mà không qua checkpoint. Nối nhánh đó qua một checkpoint.",
  "node-count": "Giữ workflow trong 7–14 bước. Gộp bước quá nhỏ hoặc tách thành hai workflow.",
  "text-length": "Tiêu đề tối đa 70 ký tự; tóm tắt 60–240 ký tự và nói rõ người đọc có được gì.",
  duration: "estimatedMinutes là 15–120 phút cho nhánh dài nhất, tính cả thời gian đọc.",
  aliases: "Thêm ít nhất hai cách gọi khác mà người dùng có thể gõ khi tìm kiếm.",
  placeholder: "Thay mọi chữ TODO, TBD hoặc “sẽ bổ sung sau” bằng nội dung thật.",
  checklist: "Thêm vào checklist ít nhất một mục có required: true, mô tả kết quả kiểm chứng được.",
  "expected-output": "Thêm khối <ExpectedOutput> nói người đọc có gì trong tay sau bước này.",
  substance: "Bước quá ngắn. Viết cách làm và một ví dụ cụ thể, ít nhất 200 ký tự.",
  heading: "Tên bước đã là tiêu đề trang. Trong tệp, bắt đầu từ ##.",
  "code-language": "Ghi ngôn ngữ sau dấu ```, ví dụ ```bash hoặc ```text.",
  "sample-data": "Địa chỉ email mẫu chỉ dùng example.com, example.org, example.net hoặc tên miền kết thúc bằng .example. Không đưa dữ liệu của người thật vào ví dụ.",
  link: "Dùng https:// cho trang ngoài. Liên kết trong Watlas phải là trang có thật, ví dụ /vi/workflows/rag-design/.",
  translation: "Bản dịch phải đủ và khớp với bản gốc: mọi khóa trong text.json, mọi tệp bước, cùng số tiêu đề, khối mã, thành phần và liên kết ngoài. Xem docs/content/TRANSLATION_GUIDE.md.",
  untranslated: "Còn chữ tiếng Việt trong bản dịch. Dịch nốt, hoặc viết ví dụ không dùng tiếng Việt.",
  references: "Mục “Tham khảo” cần ít nhất một liên kết tới nguồn chính thức. Nếu không có, xóa cả mục.",
  "common-mistakes": "Thêm mục “## Lỗi thường gặp” với ít nhất hai gạch đầu dòng: lỗi gì, nhận ra thế nào, tránh ra sao.",
  "duplicate-title": "Đã có workflow trùng tên. Đổi tên, hoặc đề xuất cải tiến workflow có sẵn.",
  "duplicate-text": "Nhiều đoạn giống một workflow có sẵn. Viết lại bằng lời của bạn, hoặc dẫn liên kết tới workflow đó.",
  "duplicate-id": "Mã này đã dùng cho một trang khác. Chọn mã mới cho bản nháp.",
  collection: "Thêm mã workflow vào workflowIds của một bộ sưu tập phù hợp trong discovery.json.",
  related: "Thêm ít nhất hai workflow liên quan vào relatedIds trong discovery.json.",
  metadata: "Ghi ít nhất hai prerequisites và hai outputs cụ thể trong discovery.json.",
  "broken-link": "Mở liên kết bằng trình duyệt. Nếu trang đã chuyển hoặc mất, thay bằng địa chỉ chính thức mới.",
  version: "Tăng version trong workflow.json, ví dụ 1.0.0 thành 1.0.1. Nếu tăng progressVersion thì tăng số đầu, ví dụ 2.0.0.",
  "graph-change": "Thay đổi này làm mất tiến độ mà người đọc đã lưu. Trả lại các mã cũ; nếu thật sự cần đổi, trao đổi với maintainer rồi mới tăng progressVersion.",
  removed: "Trang đã xuất bản không được xóa hoặc đổi mã. Xem phần ngừng sử dụng trong docs/community/GOVERNANCE.md.",
  review: "Việc của maintainer: ghi lại lần review bằng pnpm content:stamp sau khi nội dung được chấp nhận, hoặc gỡ record của bản dịch đã rút bằng pnpm content:unstamp.",
  gate: "Nội dung chỉ đổi bằng pnpm content:import. Tách pull request: nội dung một bên, công cụ và quy tắc kiểm tra một bên.",
};

const registries: [RegExp, readonly { id: string; domain?: string }[]][] = [
  [/ topic$/, TAXONOMY.topics], [/ secondary topics$/, TAXONOMY.topics], [/ difficulty$/, TAXONOMY.difficulties], [/ intents$/, TAXONOMY.intents],
  [/ audiences$/, TAXONOMY.audiences], [/ tags$/, TAXONOMY.tags], [/ tools$/, TAXONOMY.tools],
];

/** One line per problem, then one way to fix each kind. */
export function describeIssues(issues: readonly Issue[]): string {
  const lines = issues.map(({ workflow, rule, message }) => {
    const registry = message.includes("unknown registry reference") && registries.find(([field]) => field.test(message))?.[1];
    // A topic belongs to one domain, so a known one can still be wrong here.
    const allowed = registry && [...new Set(registry.map(item => item.domain))].map(domain =>
      `${domain ? `${domain}: ` : ""}${registry.filter(item => item.domain === domain).map(item => item.id).join(", ")}`).join("; ");
    return `${workflow}: [${rule}] ${message}${allowed ? `. Allowed: ${allowed}` : ""}`;
  });
  const rules = [...new Set(issues.map(issue => issue.rule))].filter(rule => HINTS[rule]);
  return [...lines, "", "Cách sửa:", ...rules.map(rule => `  [${rule}] ${HINTS[rule]}`), "", `${issues.length} problem(s)`].join("\n");
}
