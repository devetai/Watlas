/** Reviewed content in both languages. What English does not have yet comes from Vietnamese, marked with `lang`. */
import type { Workflow } from "@watlas/contracts";
import { taxonomyFor, type Collection, type DiscoveryDocument, type DiscoveryWorkflow, type Guide } from "@watlas/search";
import type { Locale } from "../../../../apps/web/src/i18n/locale";
export type { Collection, Guide, Locale, Workflow };
export type Block = { type: string; name?: string; title?: string; value?: string; lang?: string; url?: string; depth?: number; ordered?: boolean; children?: Block[] };
type Part = { workflows: Workflow[]; discovery: { workflows: DiscoveryWorkflow[]; collections: Collection[]; guides: Guide[]; documents: DiscoveryDocument[] }; content: Record<string, Record<string, Block[]>> };
declare global { interface Window { WATLAS: Record<Locale, Part> } }
const all = window.WATLAS;
/** Vietnamese writes one word as two syllables. In titles and names the two stay on one line. */
const COMPOUND = new RegExp(`(?<![\\p{L}])(${"tính năng|dữ liệu|công việc|công cụ|tác vụ|sự cố|bộ nhớ|nội dung|kỹ thuật|quy trình|quy định|quy tắc|cố định|ngữ cảnh|ngân sách|chi phí|mô hình|ngôn ngữ|phiên bản|phân tích|phân loại|phân phối|chất lượng|kế hoạch|hiệu quả|ranh giới|chỉ dẫn|ứng dụng|điều khoản|hợp đồng|kiểm thử|kiểm tra|kiểm chứng|quyết định|số liệu|tự động|khôi phục|cơ sở|sản xuất|sản phẩm|hội thoại|hội thảo|nhân viên|thay đổi|đề xuất|lập lịch|định dạng|chẩn đoán|trình duyệt|tái hiện|khoanh vùng|phần mềm|so sánh|tài liệu|tài nguyên|yêu cầu|biên tập|biên soạn|thông báo|thông tin|biểu mẫu|văn bản|thay thế|xử lý|báo cáo|hành động|hành vi|theo dõi|thao tác|bàn phím|giao diện|thời gian|trực tiếp|phương án|dự phòng|dự án|dự toán|hiệu chỉnh|tóm tắt|bỏ sót|thư viện|nội bộ|cuộc họp|cá nhân|cải thiện|tra cứu|nguyên nhân|ước lượng|hóa đơn|đối soát|hồi quy|rủi ro|phát hành|phát triển|phát hiện|chuẩn bị|dịch vụ|bổ sung|hiển thị|lỗ hổng|hướng dẫn|tiêu đề|tìm kiếm|từ khóa|cảnh báo|tối ưu|truy vấn|thực thi|quá tải|con số|cấu trúc|câu hỏi|câu trả lời|trả lời|hỗ trợ|ví dụ|bằng chứng|sơ đồ|nghiên cứu|ý tưởng|giấy phép|hoàn tác|ghi chú|người dùng|người đọc|phụ đề|thiết kế|thiết lập|nền tảng|văn phòng|giới hạn|khách hàng|vận hành|ổn định|an toàn|hệ thống|bảo trì|chia sẻ|kiến thức|lộ trình|tin cậy|chăm sóc|mục tiêu|bắt đầu|hoàn thành|trong tay|thế nào|điều gì|ra sao|hoàn thành|đánh giá|bước sau|dễ dùng|mọi người|kết quả".split("|").join("|")})(?![\\p{L}])`, "giu");
const keep = (s: string) => s.replace(COMPOUND, x => x.replaceAll(" ", "\u00a0"));
for (const x of [...all.vi.discovery.workflows, ...all.vi.discovery.collections, ...all.vi.discovery.guides, ...all.vi.workflows]) x.title = keep(x.title);
for (const x of [...all.vi.discovery.collections, ...all.vi.discovery.guides]) for (const s of x.sections ?? []) s.title = keep(s.title);
for (const w of all.vi.workflows) for (const n of w.nodes) n.label = keep(n.label);
/** Facts for lists and pages. `lang` is set only when the text is not in the language of the page. */
export type Item = DiscoveryWorkflow & { lang?: Locale };

export const DOMAINS = ["ai", "development", "content-creation"] as const;
export const items = (l: Locale): Item[] => all[l].discovery.workflows;
export const item = (l: Locale, id: string): Item | undefined => all[l].discovery.workflows.find(w => w.id === id) ?? (l === "vi" ? undefined : (w => w && { ...w, lang: "vi" as const })(all.vi.discovery.workflows.find(w => w.id === id)));
export const definition = (l: Locale, id: string): Workflow | undefined => all[l].workflows.find(w => w.id === id) ?? all.vi.workflows.find(w => w.id === id);
/** Blocks of one step; undefined when the mockup does not carry the text of this workflow. */
export const content = (l: Locale, id: string, node: string): Block[] | undefined => (all[l].content[id] ?? all.vi.content[id])?.[node];
export const hasText = (id: string) => id in all.vi.content;
export const inLocale = (l: Locale, id: string) => all[l].workflows.some(w => w.id === id);
export const collections = (l: Locale) => all[l].discovery.collections;
export const collection = (l: Locale, id: string) => all[l].discovery.collections.find(c => c.id === id);
export const isPath = (c: { id: string }) => c.id.startsWith("path-");
export const guides = (l: Locale) => all[l].discovery.guides;
export const documents = (l: Locale) => all[l].discovery.documents;
const taxonomy = { en: taxonomyFor("en"), vi: Object.fromEntries(Object.entries(taxonomyFor("vi")).map(([k, list]) => [k, list.map(x => ({ ...x, label: keep(x.label) }))])) as unknown as ReturnType<typeof taxonomyFor> };
export const names = (l: Locale) => taxonomy[l];
/** Topics of a field with the number of workflows that the topic filter shows: first and second topics both count. */
export const topicsOf = (l: Locale, domain: string) => names(l).topics.filter(t => t.domain === domain).map(t => ({ ...t, n: items(l).filter(w => w.domain === domain && (w.topic === t.id || w.secondaryTopics.includes(t.id))).length })).filter(t => t.n).sort((a, b) => b.n - a.n);
export const label = (l: Locale, group: keyof ReturnType<typeof taxonomyFor>, id: string) => names(l)[group].find(x => x.id === id)?.label ?? id;
/** Paths that hold a workflow, with its place. */
export const placesOf = (l: Locale, id: string) => collections(l).filter(c => isPath(c) && c.workflowIds.includes(id)).map(c => ({ path: c, at: c.workflowIds.indexOf(id) }));
