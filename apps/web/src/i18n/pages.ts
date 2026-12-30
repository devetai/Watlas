import { type Locale, type Texts, counted, formatNumber } from "./locale";

// Texts of the static pages. Texts of interactive parts stand in the other files here: only those reach the browser.
const count = (value: number) => formatNumber("vi", value);

const vi = {
  shell: {
    skip: "Đến nội dung chính", brand: "Watlas – Trang chủ", navigation: "Điều hướng chính", search: "Tìm kiếm",
    explore: "Khám phá", collections: "Bộ sưu tập", guides: "Hướng dẫn", saved: "Workflow của tôi", about: "Giới thiệu",
    loadError: "Một phần trang chưa tải được. Dữ liệu của bạn vẫn còn.", reload: "Tải lại trang",
    /** Leads here from a page that has no translation. */
    library: "Thư viện tiếng Việt",
  },
  home: {
    title: "Thư viện workflow cho developer và tech creator",
    summary: "Khám phá cách developer và tech creator lên kế hoạch, triển khai và kiểm tra kết quả từng bước.",
    /** The second part stands in italics. */
    heading: ["Biết việc nào làm trước,", "chỗ nào phải chọn."],
    lead: "Mỗi workflow là một việc thật: các bước theo thứ tự, chỗ phải chọn và checklist để biết khi nào xong. Không cần tài khoản.",
    sample: "Workflow mẫu theo lĩnh vực", open: "Mở workflow này",
    facts: { duration: "Thời lượng", length: "Độ dài", difficulty: "Độ khó", ways: "Chỗ phải chọn" },
    steps: (from: number, to: number) => `${count(from)}${to > from ? `–${count(to)}` : ""} bước`, ways: (n: number) => n > 1 ? `${count(n)} cách đi` : "không có",
    marks: { decision: "Hình thoi: chỗ phải chọn", checkpoint: "Tam giác: điểm kiểm tra" },
    noScript: ["Bật JavaScript để tìm kiếm toàn bộ thư viện hoặc ", "duyệt workflow theo lĩnh vực", "."],
    browse: "Duyệt theo lĩnh vực", all: (n: number) => `Xem toàn bộ ${count(n)} workflow`,
    topicNote: "Số workflow của mỗi chủ đề gồm cả workflow coi đó là chủ đề phụ.", topics: (n: number) => `Xem cả ${count(n)} chủ đề`, unit: "workflow",
    featured: "Workflow nổi bật", paths: "Lộ trình học", choosePath: "Chọn lộ trình",
    pathNote: "Làm lần lượt từ đầu. Mỗi đoạn đường là một workflow, chỗ tách ra là chỗ phải chọn.", from: "Từ", until: "đến", pathPrefix: "Lộ trình: ",
    /** Time of a whole collection. */
    hours: (hours: number, minutes: number) => `${count(hours)} giờ${minutes ? ` ${count(minutes)} phút` : ""}`,
    collections: "Bộ sưu tập", allCollections: (n: number) => `Xem toàn bộ ${count(n)} bộ`,
    guides: "Hướng dẫn sử dụng", allGuides: "Xem hướng dẫn",
  },
  explore: {
    title: (label?: string) => label ? `Khám phá ${label}` : "Khám phá workflow",
    summary: (label?: string) => label ? `Tìm workflow ${label} theo mục tiêu, công cụ và thời lượng phù hợp.` : "Tìm workflow theo lĩnh vực, mục tiêu, công cụ và thời lượng phù hợp.",
    pageTitle: (title: string, page: number) => `${title} – Trang ${page}`, pageSummary: (summary: string, page: number, total: number) => `${summary} Trang ${page}/${total}.`,
    noScript: "Bạn có thể duyệt theo lĩnh vực và mở workflow mà không cần JavaScript. Bật JavaScript để tìm kiếm và kết hợp bộ lọc.",
    pages: "Trang kết quả", first: "Trang đầu", previous: "Trang trước", next: "Trang sau", last: "Trang cuối", position: (page: number, total: number) => `Trang ${page}/${total}`,
    domains: "Duyệt theo lĩnh vực", all: "Tất cả",
  },
  collections: {
    title: "Bộ sưu tập", summary: "Các workflow được chọn theo nhóm mục tiêu để bạn dễ tìm tài liệu phù hợp.",
    paths: "Lộ trình theo thứ tự", choosePath: "Chọn lộ trình", goals: "Theo mục tiêu công việc",
    order: "Thứ tự nên làm", list: "Workflow trong bộ sưu tập", related: "Bộ sưu tập liên quan",
    orderNote: "Làm lần lượt từ đầu danh sách. Mỗi workflow vẫn dùng độc lập được nếu bạn đã có kết quả của bước trước.",
    size: (n: number) => `${count(n)} workflow`,
  },
  guides: {
    title: "Hướng dẫn", summary: "Tìm hiểu cách duyệt, thực hiện và lưu lại workflow trên Watlas.",
    more: "Tiếp tục trên Watlas", explore: "Khám phá workflow", collections: "Bộ sưu tập và lộ trình", saved: "Workflow của tôi",
  },
  saved: {
    title: "Workflow của tôi", summary: "Xem các workflow bạn đã lưu, đang thực hiện và đã hoàn thành.",
    note: "Dữ liệu được lưu trên trình duyệt này, không đồng bộ giữa các thiết bị.", explore: "Khám phá workflow",
    noScript: "Bật JavaScript để đọc danh sách đã lưu và tiến độ trên trình duyệt.",
  },
  workflow: {
    library: "Thư viện workflow", position: "Vị trí trang",
    place: (index: number, total: number) => `Bước ${index}/${total} trong `, next: ". Tiếp theo: ", collections: "Thuộc bộ sưu tập ",
    jump: "Đến hướng dẫn workflow", prerequisites: "Chuẩn bị", outputs: "Kết quả đầu ra",
    noScript: "Bật JavaScript để thực hiện workflow tương tác. Bạn vẫn có thể xem các bước bên dưới.",
    steps: "Các bước trong quy trình", required: " (bắt buộc)",
    rights: "Bài viết dùng lại được theo CC BY-SA 4.0, mã mẫu và prompt theo MIT-0", except: "trừ ", terms: "Điều kiện sử dụng",
    related: "Workflow liên quan", more: "Khám phá thêm",
  },
};

const en: typeof vi = {
  shell: {
    skip: "Skip to main content", brand: "Watlas – Home", navigation: "Main navigation", search: "Search",
    explore: "Explore", collections: "Collections", guides: "Guides", saved: "My workflows", about: "About",
    loadError: "Part of this page did not load. Your data is safe.", reload: "Reload the page",
    library: "English library",
  },
  home: {
    title: "Workflow library for developers and tech creators",
    summary: "See how developers and tech creators plan, build, and check their work, one step at a time.",
    heading: ["Know what to do first,", "and where to choose."],
    lead: "Every workflow is a real task: steps in order, the points where you must choose, and checklists that tell you when it is done. No account needed.",
    sample: "Sample workflow by area", open: "Open this workflow",
    facts: { duration: "Duration", length: "Length", difficulty: "Difficulty", ways: "Choice" },
    steps: (from, to) => to > from ? `${from}–${counted(to, "step")}` : counted(from, "step"), ways: n => n > 1 ? counted(n, "way") : "none",
    marks: { decision: "Diamond: you choose", checkpoint: "Triangle: you check" },
    noScript: ["Turn on JavaScript to search the whole library, or ", "browse the workflows by area", "."],
    browse: "Browse by area", all: n => `See all ${counted(n, "workflow")}`,
    topicNote: "The number of a topic includes workflows that have it as their second topic.", topics: n => `See all ${counted(n, "topic")}`, unit: "workflows",
    featured: "Featured workflows", paths: "Learning paths", choosePath: "Choose a path",
    pathNote: "Work from the start. Each stretch is one workflow, and where it opens you choose.", from: "From", until: "to", pathPrefix: "Learning path: ",
    hours: (hours, minutes) => `${formatNumber("en", hours)} h${minutes ? ` ${minutes} min` : ""}`,
    collections: "Collections", allCollections: n => `See all ${counted(n, "collection")}`,
    guides: "How to use Watlas", allGuides: "See the guides",
  },
  explore: {
    title: label => label ? `${label} workflows` : "Explore workflows",
    summary: label => label ? `Find workflows in ${label} that match your goal, your tools, and the time you have.` : "Find workflows by area, goal, tool, and duration.",
    pageTitle: (title, page) => `${title} – Page ${page}`, pageSummary: (summary, page, total) => `${summary} Page ${page} of ${total}.`,
    noScript: "You can browse by area and open workflows without JavaScript. Turn it on to search and combine filters.",
    pages: "Result pages", first: "First page", previous: "Previous page", next: "Next page", last: "Last page", position: (page, total) => `Page ${page} of ${total}`,
    domains: "Browse by area", all: "All",
  },
  collections: {
    title: "Collections", summary: "Workflows grouped by goal, so you can easily find the ones you need.",
    paths: "Paths to follow in order", choosePath: "Choose a path", goals: "By goal",
    order: "Recommended order", list: "Workflows in this collection", related: "Related collections",
    orderNote: "Work through the list from the top. Each workflow also stands on its own if you already have the results of the previous one.",
    size: n => counted(n, "workflow"),
  },
  guides: {
    title: "Guides", summary: "Learn how to browse, follow, and save workflows on Watlas.",
    more: "Continue on Watlas", explore: "Explore workflows", collections: "Collections", saved: "My workflows",
  },
  saved: {
    title: "My workflows", summary: "The workflows you have saved, started, and completed.",
    note: "This data stays in this browser and is not synced between devices.", explore: "Explore workflows",
    noScript: "Turn on JavaScript to read your saved list and progress from this browser.",
  },
  workflow: {
    library: "Workflow library", position: "You are here",
    place: (index, total) => `Workflow ${index} of ${total} in `, next: ". Next: ", collections: "Part of ",
    jump: "Go to the workflow", prerequisites: "Before you start", outputs: "What you will have",
    noScript: "Turn on JavaScript to work through this workflow. You can still read the steps below.",
    steps: "Steps in this workflow", required: " (required)",
    rights: "You may reuse this text under CC BY-SA 4.0, and the code samples and prompts under MIT-0", except: "except ", terms: "Terms of use",
    related: "Related workflows", more: "Explore more",
  },
};

export const pageTexts: Texts<typeof vi> = { vi, en };
/** Fragment names readers may have bookmarked: the Vietnamese ones never change. */
export const anchors: Record<Locale, { search: string; license: string }> = {
  vi: { search: "tim-kiem", license: "giay-phep" }, en: { search: "search", license: "license" },
};
