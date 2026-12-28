# Quản trị nội dung

Ai làm gì, ai sở hữu gì, và điều gì xảy ra với nội dung theo thời gian.

## Vai trò

| Vai trò | Trách nhiệm | Không được |
| --- | --- | --- |
| **Chủ dự án** | Chọn giấy phép, mức công khai, chính sách riêng tư; bổ nhiệm và thôi nhiệm maintainer | |
| **Maintainer** | Trả lời đề xuất, phân reviewer, chấp nhận, nhập và phát hành, theo dõi hạn xem lại, giữ quy tắc ứng xử | Chấp nhận bài thiếu review; ghi review chưa diễn ra; sửa quy tắc và nội dung trong cùng một pull request |
| **Reviewer** | Làm theo [danh sách kiểm tra](REVIEW_CHECKLIST.md), nêu rõ đã chạy gì, rút lui khi có xung đột lợi ích | Review bài của mình; tự viết lại bài thay tác giả |
| **Tác giả** | Nội dung đúng và tự viết, nguồn rõ, sửa theo review | Gửi nội dung mình không có quyền |

Danh sách maintainer: [`maintainers.json`](https://github.com/devetai/watlas/blob/main/packages/content-pipeline/maintainers.json).
Đổi danh sách cần pull request riêng do chủ dự án duyệt.

Khi chỉ có một maintainer, người đó không thể vừa viết vừa review. Bài của maintainer cần hai reviewer khác, có thể là
trợ lý AI độc lập được ghi rõ. Mục tiêu là có maintainer thứ hai trước khi nhận bài thường xuyên.

Bất đồng: tác giả và reviewer trao đổi trong pull request; maintainer quyết định; chủ dự án là cấp cuối.

## Quyền sở hữu nội dung

- Tác giả giữ bản quyền phần mình viết và đóng góp theo giấy phép của kho nội dung: bài viết CC BY-SA 4.0, mã mẫu và
  prompt MIT-0, công cụ MIT. Mỗi commit có dòng ký theo DCO 1.1. Dự án không xin thêm quyền nào khác, nên muốn đổi
  giấy phép về sau thì phải hỏi từng tác giả.
- 100 workflow đầu tiên được soạn dưới sự chỉ đạo của chủ dự án, có AI hỗ trợ.
- Kho nội dung chưa công khai, nên chưa nhận bài của người ngoài.
- Tên, logo Watlas và tên miền không thuộc giấy phép nội dung trong bất kỳ trường hợp nào.
- Sau khi xuất bản, maintainer có thể sửa để giữ bài đúng. Bài không “thuộc về” riêng tác giả, và người khác có thể
  đề xuất sửa.

## Ghi công

- Lịch sử Git của kho nội dung và bản ghi review nêu tài khoản GitHub của tác giả.
- Không ghi tên thật, email hay nơi làm việc trừ khi chính tác giả yêu cầu. Tác giả có thể đổi hoặc bỏ cách ghi công.
- Mã, quy tắc hoặc hình ảnh mượn được ghi nguồn và giấy phép ngay tại bước dùng nó. Nguồn cấm bản phái sinh hoặc cấm
  dùng thương mại thì chỉ được dẫn liên kết.
- AI không phải tác giả. Người gửi chịu trách nhiệm và khai báo mức độ sử dụng.

## Nội dung trùng lặp

1. Cùng việc, cùng kết quả: cải tiến workflow đang có.
2. Cùng việc, khác đối tượng hoặc rủi ro: chấp nhận nếu quyết định và kết quả khác nhau, và hai bài liên kết với nhau.
3. Trùng câu chữ: kiểm tra tự động dừng khi hơn 15% cụm sáu từ xuất hiện ở bài khác. Không né bằng cách đổi vài từ.
4. Chép từ nguồn ngoài: từ chối. Nếu đã xuất bản, sửa hoặc gỡ phần đó ngay, rồi mới tìm hiểu.

## Nội dung lỗi thời

- Mỗi bài có mức rủi ro và ngày xem lại: thấp 12 tháng, trung bình 6 tháng, cao 3 tháng. Maintainer chạy
  `pnpm content:due` mỗi tháng.
- Báo lỗi từ người đọc được xem trước hạn. Hướng dẫn gây mất dữ liệu, lộ bí mật hoặc tốn tiền: sửa hoặc thêm cảnh báo
  trước mọi việc khác.
- Xem lại mà không cần sửa vẫn là một lần review đủ người và có bản ghi mới.
- Quá hạn không làm hỏng bản dựng, nhưng quá 90 ngày thì sửa, thêm cảnh báo hoặc ngừng sử dụng.

## Phiên bản

| Thay đổi | `version` | `progressVersion` | Cần |
| --- | --- | --- | --- |
| Sửa chữ, liên kết, tiêu đề, ví dụ | Tăng số cuối | Giữ | Hai review |
| Viết lại đáng kể, cùng các bước | Tăng số giữa | Giữ | Hai review |
| Thêm, bớt, nối lại bước, lựa chọn, checklist | Tăng số đầu | Tăng 1 | Hai review và chủ dự án đồng ý: người đọc phải bắt đầu lại |

Mã của workflow, bước, lựa chọn và mục checklist không đổi và không dùng lại.

## Ngừng sử dụng

Trang đã xuất bản không bị xóa: người đọc có liên kết và tiến độ đã lưu.

1. Mở issue nêu lý do và workflow thay thế, nếu có.
2. Thêm khối `Warning` ở đầu bước thứ nhất: từ khi nào, vì sao, dùng gì thay. Nói điều đó trong tóm tắt.
3. Bỏ khỏi các danh sách giới thiệu; giữ trong một bộ sưu tập để trang vẫn tới được.
4. Bài này đi qua đủ quy trình như mọi thay đổi khác.

**Có yêu cầu pháp lý, hoặc nội dung gây hại:** hành động trong ngày, tìm hiểu sau.

1. Thay phần bị khiếu nại, giữ nguyên các bước, rồi nhập như thường để trang vẫn mở được. Nếu là cả một bước: viết khối
   `Warning`, ít nhất 200 ký tự hướng dẫn trung lập và một `ExpectedOutput`. Vẫn phải tăng `version` và có hai review;
   trợ lý AI được ghi rõ tên giúp làm việc này trong ngày.
2. Báo chủ dự án. Trả lời người yêu cầu: đã làm gì, khi nào quyết định xong.
3. Chỉ khi phải gỡ cả trang: chủ dự án duyệt, một pull request riêng đổi quy tắc và chuyển hướng địa chỉ cũ, sau đó mới
   nhập nội dung. Cổng cố ý không cho gỡ trang bằng một lần nhập thường.
