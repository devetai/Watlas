# Watlas workflows

Nội dung tiếng Việt và tiếng Anh của [Watlas](https://watlas.devet.dev): workflow tương tác cho developer và tech creator.

> **Kho này chưa công khai.** Bản bạn đang có là kho gốc, hoặc được tạo từ kho nền tảng để soạn và kiểm tra trên máy.

| Thư mục | Nội dung |
| --- | --- |
| `content/<mã>/` | Một workflow: `workflow.json` (các bước) và `vi/*.mdx` (hướng dẫn); `en/` là bản dịch, nếu có |
| `content/discovery.json` | Phân loại, liên kết giữa các workflow, bộ sưu tập, hướng dẫn |
| `schemas/` | Cấu trúc `workflow.json` và các mã phân loại hợp lệ |
| `validator/` | Bộ kiểm tra, giống hệt bản của trang web |
| `docs/` | Hướng dẫn, quy trình, quản trị |

```sh
pnpm install --frozen-lockfile
pnpm content:lint
```

Bắt đầu với [hướng dẫn soạn workflow](docs/community/WORKFLOW_AUTHORING.md) và [CONTRIBUTING](CONTRIBUTING.md).

## Giấy phép

| Phần | Giấy phép |
| --- | --- |
| Bài viết trong `content/` | [CC BY-SA 4.0](LICENSES/CC-BY-SA-4.0.txt): dùng tự do, ghi nguồn Watlas, bản sửa giữ cùng giấy phép |
| Mã mẫu và prompt trong bài | [MIT-0](LICENSES/MIT-0.txt): dùng tự do, không cần ghi nguồn |
| Cấu trúc, bộ kiểm tra, mẫu | [MIT](LICENSES/MIT.txt) |
| `docs/` và `CODE_OF_CONDUCT.md` | Hiện chưa có giấy phép |

Phạm vi chính xác và ngoại lệ nằm trong [LICENSE](LICENSE). Tên và logo Watlas không thuộc giấy phép nào ở trên.

Tên sản phẩm trong nội dung thuộc về chủ sở hữu của chúng và chỉ dùng để gọi tên; không có quan hệ tài trợ hay hợp tác.
Nội dung mang tính tham khảo, không phải tư vấn pháp lý, thuế, tài chính hay bảo mật.
