# Watlas workflows

Nội dung tiếng Việt của [Watlas](https://watlas.devet.dev): workflow tương tác cho developer và tech creator.

> **Chưa công khai và chưa có giấy phép.** Bản này được tạo từ kho nền tảng để soạn và kiểm tra trên máy. Nó không cho
> phép sao chép, sửa đổi hay phân phối lại. Đoạn này được thay khi chủ dự án chọn giấy phép.

| Thư mục | Nội dung |
| --- | --- |
| `content/<mã>/` | Một workflow: `workflow.json` (các bước) và `vi/*.mdx` (hướng dẫn) |
| `content/discovery.json` | Phân loại, liên kết giữa các workflow, bộ sưu tập, hướng dẫn |
| `schemas/` | Cấu trúc `workflow.json` và các mã phân loại hợp lệ |
| `validator/` | Bộ kiểm tra, giống hệt bản của trang web |
| `docs/` | Hướng dẫn, quy trình, quản trị |

```sh
pnpm install --frozen-lockfile
pnpm content:lint
```

Bắt đầu với [hướng dẫn soạn workflow](docs/community/WORKFLOW_AUTHORING.md) và [CONTRIBUTING](CONTRIBUTING.md).

Tên sản phẩm trong nội dung thuộc về chủ sở hữu của chúng và chỉ dùng để gọi tên; không có quan hệ tài trợ hay hợp tác.
Nội dung mang tính tham khảo, không phải tư vấn pháp lý, thuế, tài chính hay bảo mật.
