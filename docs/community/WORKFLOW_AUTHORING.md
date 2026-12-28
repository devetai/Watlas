# Hướng dẫn soạn workflow

Đi từ con số không tới một workflow vượt qua mọi kiểm tra tự động, trên máy của bạn. Chưa cần quen dự án; bạn chỉ
cần biết dùng terminal và một trình soạn thảo.

> Hiện dự án chưa nhận bài viết của người ngoài vì kho nội dung chưa công khai. Xem
> [CONTRIBUTING](https://github.com/devetai/watlas/blob/main/CONTRIBUTING.md) trước khi bỏ nhiều công sức.

## 1. Chuẩn bị

Cần Git, Node.js 24 và pnpm 11.25.0 (`npm install --global pnpm@11.25.0`).

```sh
git clone https://github.com/devetai/watlas.git
cd watlas
pnpm install --frozen-lockfile
pnpm content:workspace ../watlas-draft
cd ../watlas-draft
pnpm install --frozen-lockfile
pnpm content:lint
```

Dòng cuối phải báo `Editorial checks passed`. Thư mục `watlas-draft` là bản làm việc của bạn: toàn bộ nội dung đang
có, công cụ kiểm tra và tài liệu. Nên lưu lại bằng Git ngay: `git init -b main`, `git add .`, `git commit -m "Bản gốc"`.
Các lệnh từ bước 3 chạy trong thư mục này, trừ lệnh xem trước.

Nếu cài đặt dừng với `Unsupported engine`, bạn đang dùng sai phiên bản. Kiểm tra bằng `node --version` và
`pnpm --version`.

## 2. Chọn chủ đề

Một workflow đáng viết khi trả lời “có” cho cả sáu câu:

1. Có người làm việc này trong tuần này, trong một lần 15–120 phút?
2. Kết thúc có thứ dùng được: tệp, quyết định, bài kiểm thử, bản nháp?
3. Có ít nhất một quyết định làm thay đổi việc cần làm tiếp?
4. Làm được từ đầu tới cuối mà không cần workflow khác?
5. Dữ kiện kiểm chứng được và còn đúng sau sáu tháng?
6. Khác với mọi workflow đang có?

Tìm trên [watlas.devet.dev](https://watlas.devet.dev/vi/explore/) trước. Nếu đã có workflow gần giống, đề xuất cải
tiến nó. Sau đó mở issue “Đề xuất workflow” và chờ phản hồi trước khi viết.

## 3. Tạo bản nháp

```sh
pnpm content:new doc-log-loi development "Đọc log để tìm nguyên nhân" --topic=debugging
```

| Phần | Ý nghĩa |
| --- | --- |
| `doc-log-loi` | Mã: chữ thường không dấu, số, dấu gạch ngang. Thành địa chỉ trang và không đổi được sau khi xuất bản |
| `development` | Lĩnh vực: `ai`, `development` hoặc `content-creation` |
| `--topic=` | Chủ đề trong lĩnh vực đó. Bỏ hẳn tùy chọn này khỏi lệnh để xem danh sách |

Lệnh tạo `content/doc-log-loi/` và một mục trong `content/discovery.json`:

- `workflow.json`: các bước, đường đi, checklist, tiêu đề, tóm tắt.
- `vi/*.mdx`: hướng dẫn của từng bước.

## 4. Viết

Bắt đầu với đường đi, rồi mới viết chữ. Xem nhanh đường đi bằng `pnpm content:outline doc-log-loi`.

**Trong `workflow.json`**, thay mọi `TODO`. Mỗi bước có một `type`:

| `type` | Dùng khi | Cần có |
| --- | --- | --- |
| `action` | Người đọc làm một việc | `contentFile`, `checklist` với ít nhất một mục `required: true` |
| `decision` | Người đọc chọn một nhánh | `contentFile`, `options`, và mỗi lựa chọn một đường ra khác nhau |
| `checkpoint` | Người đọc kiểm tra kết quả | Như `action`. Mọi nhánh đều phải đi qua ít nhất một checkpoint |
| `start`, `end` | Điểm đầu và cuối | Chỉ `id` và `label` |

Muốn thêm một bước, thêm vào `nodes`, nối lại trong `edges` rồi tạo tệp trong `vi/`. `id` là vĩnh viễn: tiến độ của
người đọc gắn với nó.

**Trong mỗi tệp `.mdx`**, viết ít nhất 200 ký tự: việc cần làm, cách làm, một ví dụ cụ thể. Ví dụ một bước đủ tốt:

````md
## Khoanh vùng thời gian

Tìm dòng lỗi đầu tiên, không phải dòng cuối. Lỗi sau thường là hậu quả của lỗi trước. Trong ví dụ này, ứng dụng
giả định “Kho Sách” bắt đầu trả lỗi 500 lúc 09:12.

```bash
grep -n "ERROR" app.log | head -n 5
```

Đọc thêm 20 dòng phía trên dòng tìm được và ghi lại mã yêu cầu.

<ExpectedOutput>

Một dòng log là lỗi đầu tiên, kèm thời điểm và mã yêu cầu.

</ExpectedOutput>
````

Dùng được: tiêu đề từ `##`, đoạn văn, danh sách, chữ đậm/nghiêng, liên kết, mã trong dòng, khối mã có ghi ngôn ngữ,
và `Tip`, `Warning`, `ExpectedOutput`, `PromptBlock`. Không dùng được: bảng, ảnh, trích dẫn khối, HTML, biểu thức.
Chừa một dòng trống sau thẻ mở và trước thẻ đóng.

**Trong `content/discovery.json`**, sửa mục của bạn: hai điều kiện (`prerequisites`), hai kết quả (`outputs`), hai
workflow liên quan (`relatedIds`), độ khó, đối tượng, công cụ. Mã hợp lệ nằm trong `schemas/taxonomy.vi.json`. Rồi
thêm mã workflow vào `workflowIds` của một bộ sưu tập ở cuối tệp.

Quy tắc viết quan trọng nhất:

- Một ví dụ duy nhất đi suốt workflow, dùng dữ liệu bịa và nói rõ là bịa. Email mẫu dùng `example.com`; số điện
  thoại mẫu dùng dãy nhiều số 0 như `0900 000 001`.
- Tự viết. Không chép, không dịch sát bài của người khác. Nếu mượn một đoạn mã hoặc quy tắc, ghi nguồn ngay tại đó.
- Lệnh và mã phải chạy được. Cảnh báo trước mọi thao tác xóa hoặc ghi đè, kèm cách hoàn tác.
- Không khẳng định con số bạn chưa đo.
- Nếu có dùng AI để soạn, bạn vẫn chịu trách nhiệm từng câu, và khai báo điều đó khi gửi.

## 5. Kiểm tra và xem trước

```sh
pnpm content:lint
pnpm content:links doc-log-loi
```

`content:lint` liệt kê mọi vấn đề kèm cách sửa. `content:links` mở thử các liên kết ngoài và cần mạng.

Xem như trên trang thật, từ thư mục `watlas`:

```sh
pnpm content:preview --content=../watlas-draft/content
```

Mở `http://127.0.0.1:4321/vi/workflows/doc-log-loi/`, đi hết từng nhánh, xem cả trên màn hình hẹp. Dừng bằng
Ctrl+C. Sau khi sửa nội dung, chạy lại lệnh.

## 6. Tự đọc lại

Đi qua [danh sách kiểm tra khi review](REVIEW_CHECKLIST.md). Đó đúng là danh sách mà reviewer dùng.

## Sửa lỗi kiểm tra

Mỗi dòng lỗi có dạng `mã-workflow: [quy tắc] chi tiết`. `Unexpected content file` nghĩa là có tệp lạ, ví dụ bản sao lưu
của trình soạn thảo: xóa nó, hoặc kiểm tra lại `--content=`.

| Quy tắc | Nghĩa là | Cách sửa |
| --- | --- | --- |
| `graph` | `workflow.json` sai cấu trúc hoặc sai đường đi | Phần sau `Look at` nêu đúng bước cần sửa. Đường dẫn như `/nodes/3` là phần tử thứ tư. Lỗi dấu phẩy có ghi số dòng. Mỗi bước có một đường ra, mỗi lựa chọn có một đường ra, không vòng lặp, không bước bị bỏ rơi |
| `mdx` | Tệp bước dùng cú pháp không được phép, thiếu hoặc thừa | `Unsupported syntax table`: đổi bảng thành danh sách; chữ gạch ngang và ô đánh dấu `[ ]` cũng không dùng được. Cần hiện đúng các ký tự đó thì đặt trong khối mã. `Unknown component`: chỉ dùng bốn khối cho phép. Lỗi có `<` hoặc `{`: đặt chúng trong dấu `` ` ``. `Hidden character`: có ký tự vô hình; xóa rồi gõ lại đoạn đó, bỏ emoji nếu có |
| `taxonomy` | `discovery.json` thiếu mục hoặc dùng mã lạ | Với mã lạ, dòng lỗi liệt kê các mã hợp lệ; chủ đề phải thuộc đúng lĩnh vực của workflow |
| `placeholder` | Còn chữ TODO, TBD, “sẽ bổ sung sau” | Viết nội dung thật |
| `decision` | Không có bước quyết định | Thêm một lựa chọn thật sự làm đổi việc cần làm |
| `checkpoint` | Không có checkpoint | Thêm bước kiểm tra kết quả |
| `checkpoint-path` | Một nhánh tới cuối mà không qua checkpoint | Nối nhánh đó qua checkpoint |
| `node-count` | Ít hơn 7 hoặc nhiều hơn 14 bước | Gộp hoặc tách |
| `checklist` | Bước thiếu mục bắt buộc | Thêm một mục `required: true` kiểm chứng được |
| `expected-output` | Bước thiếu `<ExpectedOutput>` | Nói người đọc có gì sau bước này |
| `substance` | Bước dưới 200 ký tự | Thêm cách làm và ví dụ |
| `heading` | Dùng `#` trong tệp bước | Bắt đầu từ `##` |
| `code-language` | Khối mã không ghi ngôn ngữ | Viết ` ```bash `, ` ```json ` hoặc ` ```text ` |
| `common-mistakes` | Thiếu mục “Lỗi thường gặp” | Thêm `## Lỗi thường gặp` với ít nhất hai gạch đầu dòng |
| `references` | Mục “Tham khảo” không có liên kết | Thêm nguồn chính thức hoặc xóa mục |
| `link` | Liên kết `http:`, neo `#`, hoặc trang không tồn tại | Dùng `https:`; liên kết trong trang viết đủ, ví dụ `/vi/workflows/rag-design/` |
| `sample-data` | Email mẫu có thể là của người thật | Dùng `example.com` hoặc tên miền `.example` |
| `text-length` | Tiêu đề quá 70 ký tự, tóm tắt ngoài 60–240 | Viết lại cho vừa |
| `duration` | Thời gian ngoài 15–120 phút | Tính theo nhánh dài nhất |
| `aliases` | Ít hơn hai cách gọi khác | Thêm từ người dùng hay tìm |
| `metadata` | Thiếu điều kiện hoặc kết quả | Ghi ít nhất hai mỗi loại |
| `related` | Ít hơn hai workflow liên quan | Thêm vào `relatedIds` |
| `collection` | Chưa thuộc bộ sưu tập nào | Thêm mã vào `workflowIds` của một bộ sưu tập |
| `duplicate-title` | Trùng tên workflow khác | Đổi tên, hoặc cải tiến workflow có sẵn |
| `duplicate-text` | Nhiều cụm từ giống workflow khác | Viết lại; dẫn liên kết thay vì lặp |
| `duplicate-id` | Mã đã thuộc về trang khác | Chọn mã khác |
| `broken-link` | Liên kết ngoài không mở được | Tìm địa chỉ mới. Vài trang chặn công cụ tự động: mở bằng trình duyệt rồi báo reviewer |
| `version` | Sửa workflow đã xuất bản mà chưa tăng phiên bản | Tăng số cuối của `version`; tăng số đầu nếu `progressVersion` tăng |
| `graph-change` | Đổi bước, lựa chọn hoặc checklist đã xuất bản | Trả lại mã cũ. Nếu bắt buộc phải đổi, trao đổi trước: người đọc sẽ mất tiến độ đã lưu |
| `translation` | Bản dịch thiếu hoặc không khớp bản gốc | Đủ mọi khóa trong `text.json`, mọi tệp bước, cùng số tiêu đề, khối mã, thành phần và liên kết ngoài. Xem [hướng dẫn dịch](../content/TRANSLATION_GUIDE.md) |
| `untranslated` | Còn chữ tiếng Việt trong bản dịch | Dịch nốt, hoặc viết ví dụ không dùng tiếng Việt |
| `removed` | Mất một trang đã xuất bản | Khôi phục. Xem “Ngừng sử dụng” trong [quản trị nội dung](GOVERNANCE.md) |

Hai quy tắc `version` và `graph-change` xuất hiện khi so với bản trước. Để tự so, từ thư mục `watlas`:

```sh
pnpm content:compare --content=../watlas-draft/content
```
