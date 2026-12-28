# Danh sách kiểm tra khi review

Sao chép phần cần dùng vào nhận xét pull request. Đánh dấu điều bạn **đã tự làm**, không phải điều bạn tin là đúng.
Một mục “Chặn” chưa đạt thì chưa được chấp nhận.

## Tác giả, trước khi gửi

- [ ] `content:lint` đạt; đã xem trước và đi hết mọi nhánh
- [ ] Tự viết; mọi đoạn mã, quy tắc hoặc số liệu mượn đều ghi nguồn tại chỗ
- [ ] Đã khai báo việc dùng AI, nếu có
- [ ] Không có dữ liệu thật của người hoặc công ty nào

## Review kỹ thuật

Chặn:

- [ ] Đã đi từng nhánh từ đầu tới cuối; không bước nào cần thứ mà bước trước chưa cho
- [ ] Đã chạy mọi lệnh và đoạn mã chạy được; kết quả đúng như bài viết
- [ ] Đã mở mọi nguồn; nguồn thật sự nói điều mà bài viết dẫn
- [ ] Thao tác xóa, ghi đè, tốn tiền hoặc lộ dữ liệu có cảnh báo trước và có cách hoàn tác
- [ ] Prompt và lệnh không yêu cầu người đọc dán khóa, mật khẩu hay dữ liệu khách hàng
- [ ] Đã so đoạn mã và cách diễn đạt đáng ngờ với nguồn được dẫn; giấy phép của nguồn cho phép dùng

Nên có:

- [ ] Tiêu chí quyết định quan sát được, không phải cảm giác
- [ ] Checkpoint kiểm tra kết quả, không hỏi “đã đọc chưa”
- [ ] Thời lượng hợp lý cho nhánh dài nhất

## Review biên tập

Chặn:

- [ ] Kết quả cuối dùng được, và tóm tắt nói đúng kết quả đó
- [ ] Không trùng mục đích với workflow đang có
- [ ] Không quảng cáo, không khẳng định con số chưa đo
- [ ] Không đưa lời khuyên pháp lý, y tế, tài chính; chỉ người cần hỏi

Nên có:

- [ ] Tiếng Việt tự nhiên, xưng “bạn”, thuật ngữ nhất quán
- [ ] Một ví dụ đi suốt bài
- [ ] “Lỗi thường gặp” cụ thể cho việc này
- [ ] Bộ sưu tập, workflow liên quan, độ khó và từ khóa hợp lý

## Bản dịch tiếng Anh

Chặn:

- [ ] Kỹ thuật: đã so từng bước với bản tiếng Việt; số liệu, điều kiện, cảnh báo và mục checklist mang cùng nghĩa
- [ ] Kỹ thuật: đoạn mã và dữ liệu mẫu đã đổi vẫn chạy được, và nhất quán giữa các bước
- [ ] Ngôn ngữ: đọc bản tiếng Anh trước, không nhìn bản gốc; không câu nào hiểu sai hoặc hiểu theo hai cách

Nên có:

- [ ] Ngôn ngữ: tự nhiên, thuật ngữ nhất quán, nhãn trên sơ đồ khớp với tên được nhắc trong các bước

## Maintainer, khi chấp nhận

- [ ] Đề xuất đã được đồng ý; tác giả đã xác nhận quyền đóng góp
- [ ] Hai reviewer khác nhau và khác tác giả; mọi mục Chặn đã xong
- [ ] Pull request chỉ đổi nội dung
- [ ] Mức rủi ro và ngày xem lại phù hợp với chủ đề
- [ ] Với workflow đã xuất bản: mã không đổi, `version` tăng
- [ ] Nếu `progressVersion` tăng: chủ dự án đã đồng ý bằng văn bản trong issue
- [ ] Đã chạy cổng nội dung từ `main` với `--source=` và đọc mọi `NOTICE`

## Cách nhận xét

Ghi mức độ ở đầu: **Chặn**, **Nên sửa** hoặc **Gợi ý**. Nêu vị trí, vấn đề người đọc sẽ gặp và một cách sửa. Kết luận
bằng “Đạt” hoặc “Cần sửa”.
