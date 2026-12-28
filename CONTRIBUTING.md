# Đóng góp cho Watlas

Cảm ơn bạn muốn giúp Watlas tốt hơn. Trang này cho biết bạn có thể đóng góp gì ngay bây giờ và bắt đầu từ đâu.

## Hiện nhận gì

| Bạn muốn | Cách làm | Hiện nhận? |
| --- | --- | --- |
| Báo nội dung sai hoặc lỗi thời | Mở issue “Nội dung sai hoặc lỗi thời” | Có |
| Báo lỗi trang web | Mở issue “Lỗi trang web” | Có |
| Đề xuất workflow mới | Mở issue “Đề xuất workflow” | Có |
| Soạn và tự kiểm tra một workflow | [Hướng dẫn soạn workflow](docs/community/WORKFLOW_AUTHORING.md) | Có, trên máy của bạn |
| Gửi bản nháp để xuất bản | Pull request vào kho nội dung | **Chưa**, xem bên dưới |
| Gửi mã nguồn | Pull request vào kho này | **Chưa**, xem bên dưới |

## Vì sao chưa nhận bài viết và mã nguồn

- **Bài viết:** điều khoản đã có, nhưng kho nội dung chưa công khai nên chưa có nơi nhận. Khi mở, bạn giữ bản quyền,
  đóng góp theo giấy phép của kho và ký mỗi commit theo [DCO](companion/DCO). Chi tiết:
  [CONTRIBUTING của kho nội dung](companion/CONTRIBUTING.md).
- **Mã nguồn của trang web:** phần này giữ toàn bộ bản quyền, nên chưa có điều khoản để nhận mã của người ngoài.

Đừng gửi toàn văn bản nháp trong issue: chỉ cần ý tưởng.

## Được dùng lại những gì

| Phần | Giấy phép |
| --- | --- |
| Bài viết, bộ sưu tập, hướng dẫn | CC BY-SA 4.0: dùng tự do kể cả thương mại, ghi nguồn Watlas, bản sửa giữ cùng giấy phép |
| Mã mẫu và prompt trong bài | MIT-0: dùng tự do, không cần ghi nguồn |
| Công cụ cho người viết | MIT |
| Trang web, thiết kế, tài liệu dự án, tên và logo | Giữ toàn bộ bản quyền |

Phạm vi chính xác và ngoại lệ nằm trong [LICENSE](LICENSE).

## Nội dung và nền tảng là hai phần riêng

- **Nội dung**: workflow, bộ sưu tập, hướng dẫn. Sẽ nằm ở một kho riêng, chưa công khai. Hiện bạn tạo được một
  bản làm việc đầy đủ của kho đó bằng `pnpm content:workspace`.
- **Nền tảng**: trang web, công cụ kiểm tra và quy trình phát hành. Nằm ở kho này. Thư mục `content-release/` là
  bản chụp nội dung đã duyệt, chỉ được thay bằng lệnh nhập, không sửa trực tiếp.

## Một workflow đi tới trang web thế nào

Đề xuất → Bản nháp → Tự kiểm tra → Review kỹ thuật → Review biên tập → Chấp nhận → Nhập bản chụp → Phát hành.
Không có đường tắt. Chi tiết: [quy trình đóng góp nội dung](docs/community/CONTRIBUTION_PIPELINE.md).

## Trước khi gửi bất cứ thứ gì

- Đọc [quy tắc ứng xử](CODE_OF_CONDUCT.md).
- Không gửi mật khẩu, khóa, dữ liệu khách hàng hay thông tin cá nhân. Issue là công khai.
- Không mô tả lỗ hổng bảo mật trong issue. Kênh báo riêng chưa được mở; hãy chỉ ghi rằng bạn cần một kênh riêng.

## Đọc thêm

- [Hướng dẫn soạn workflow](docs/community/WORKFLOW_AUTHORING.md), kèm cách sửa từng lỗi kiểm tra
- [Danh sách kiểm tra khi review](docs/community/REVIEW_CHECKLIST.md)
- [Quản trị nội dung](docs/community/GOVERNANCE.md): vai trò, quyền sở hữu, ghi công, trùng lặp, ngừng sử dụng
- [Sổ tay biên tập](docs/content/EDITORIAL_HANDBOOK.md) (tiếng Anh): tiêu chuẩn đầy đủ
