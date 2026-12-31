import { type Texts, counted } from "./locale";

const vi = {
  tooLarge: "Tệp quá lớn để là bản sao lưu của Watlas.", notBackup: "Tệp không phải bản sao lưu của Watlas.",
  unsupported: "Bản sao lưu này thuộc phiên bản chưa được hỗ trợ. Hãy tải lại trang rồi thử lại.", damaged: "Bản sao lưu bị hỏng.",
  listInvalid: "Danh sách đã lưu trên trình duyệt đang lỗi. Hãy đặt lại danh sách trước khi nhập.",
  noGraph: "Không tải được dữ liệu để kiểm tra bản sao lưu. Chưa có gì thay đổi; hãy kiểm tra kết nối rồi thử lại.",
  raced: "Tiến độ vừa thay đổi ở tab khác. Chưa có gì được nhập; hãy chọn lại tệp.", listUnreadable: "Không đọc được danh sách đã lưu. Chưa có gì được nhập.",
  listFull: "Danh sách đã lưu sẽ vượt giới hạn. Chưa có gì được nhập.", noRoom: "Trình duyệt không còn chỗ để lưu. Dữ liệu trước đó được giữ nguyên.",
};
const en: typeof vi = {
  tooLarge: "This file is too large to be a Watlas backup.", notBackup: "This file is not a Watlas backup.",
  unsupported: "This backup version is not supported yet. Reload the page and try again.", damaged: "This backup is damaged.",
  listInvalid: "The saved list in this browser is damaged. Reset the list before you import.",
  noGraph: "The data needed to check the backup did not load. Nothing has changed. Check your connection and try again.",
  raced: "Your progress just changed in another tab. Nothing was imported. Choose the file again.", listUnreadable: "Your saved list could not be read. Nothing was imported.",
  listFull: "Your saved list would exceed its limit. Nothing was imported.", noRoom: "This browser is out of storage space. Your existing data is unchanged.",
};
export const backupErrors: Texts<typeof vi> = { vi, en };

const viPanel = {
  noStorage: "Không thể truy cập bộ nhớ trình duyệt. Chưa có gì thay đổi.",
  created: (sessions: number, bookmarks: number, skipped: number, outdated: number, unchecked: number) =>
    `Đã tạo tệp với ${sessions} tiến độ và ${bookmarks} workflow đã lưu.${skipped ? ` ${skipped} mục bị hỏng không đưa vào được.` : ""}${outdated ? ` Có ${outdated} tiến độ không khớp với workflow hiện tại; tệp vẫn giữ nhưng có thể không nhập lại được.` : ""}${unchecked ? ` Chưa kiểm tra được ${unchecked} tiến độ vì dữ liệu workflow chưa tải được.` : ""}`,
  checking: "Đang kiểm tra tệp…", nothingUsable: (n: number) => `Không có gì để nhập: ${n} mục trong tệp không dùng được với thư viện hiện tại.`,
  nothingNew: "Trình duyệt này đã có đủ dữ liệu trong tệp.", confirmReplace: (n: number) => `Thay ${n} tiến độ hiện có bằng bản trong tệp? Không thể hoàn tác.`,
  imported: (sessions: number, bookmarks: number) => `Đã nhập ${sessions} tiến độ và ${bookmarks} workflow đã lưu.`,
  title: "Dữ liệu của bạn", intro: "Tiến độ và danh sách đã lưu chỉ nằm trên trình duyệt này; xóa dữ liệu trang sẽ mất chúng. Tải tệp sao lưu để giữ lại hoặc chuyển sang thiết bị khác.",
  download: "Tải tệp sao lưu", upload: "Nhập từ tệp", choose: "Chọn tệp sao lưu", review: "Kiểm tra trước khi nhập",
  added: (n: number) => `${n} tiến độ mới`, bookmarks: (n: number) => `${n} workflow đã lưu mới`, unchanged: (n: number) => `${n} tiến độ đã giống nhau`,
  conflicts: (n: number) => `${n} tiến độ khác với bản trên trình duyệt này: `, unusable: (n: number) => `${n} mục không dùng được với thư viện hiện tại, sẽ bị bỏ qua`,
  importNew: "Chỉ nhập phần mới", import: "Nhập", importAll: "Nhập và thay bản hiện có", replace: "Thay bằng bản trong tệp", cancel: "Hủy", cancelled: "Chưa có gì được nhập.",
};
const progress = (n: number) => counted(n, "progress record");
const enPanel: typeof viPanel = {
  noStorage: "This browser does not allow access to its storage. Nothing has changed.",
  created: (sessions, bookmarks, skipped, outdated, unchecked) =>
    `Created a file with ${progress(sessions)} and ${counted(bookmarks, "saved workflow")}.${skipped ? ` ${counted(skipped, "damaged entry", "damaged entries")} could not be included.` : ""}${outdated ? ` ${progress(outdated)} ${outdated === 1 ? "does" : "do"} not match the current workflows. ${outdated === 1 ? "It is" : "They are"} in the file, but you may not be able to import ${outdated === 1 ? "it" : "them"} again.` : ""}${unchecked ? ` ${progress(unchecked)} could not be checked because the workflow data did not load.` : ""}`,
  checking: "Checking the file…", nothingUsable: n => `Nothing to import: ${counted(n, "entry", "entries")} in the file cannot be used with the current library.`,
  nothingNew: "This browser already has everything in the file.", confirmReplace: n => `Replace ${progress(n)} in this browser with the ${n === 1 ? "copy" : "copies"} in the file? This cannot be undone.`,
  imported: (sessions, bookmarks) => `Imported ${progress(sessions)} and ${counted(bookmarks, "saved workflow")}.`,
  title: "Your data", intro: "Your progress and saved list exist only in this browser. Clearing the site data deletes them. Download a backup to keep them or to move to another device.",
  download: "Download a backup", upload: "Import from a file", choose: "Choose a backup file", review: "Check before you import",
  added: n => `${counted(n, "new progress record")}`, bookmarks: n => `${counted(n, "new saved workflow")}`, unchanged: n => `${progress(n)} already in this browser`,
  conflicts: n => `${progress(n)} ${n === 1 ? "differs from the copy" : "differ from the copies"} in this browser: `, unusable: n => `${counted(n, "entry", "entries")} that cannot be used with the current library and will be skipped`,
  importNew: "Import only what is new", import: "Import", importAll: "Import and replace existing copies", replace: "Replace with the file", cancel: "Cancel", cancelled: "Nothing was imported.",
};
export const backupTexts: Texts<typeof viPanel> = { vi: viPanel, en: enPanel };
