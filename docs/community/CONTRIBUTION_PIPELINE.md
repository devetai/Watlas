# Quy trình đóng góp nội dung

Mỗi thay đổi nội dung, kể cả bản dịch ([hướng dẫn](../content/TRANSLATION_GUIDE.md)), đi qua đủ tám bước. Bước sau chỉ bắt đầu khi bước trước xong. Lý do và phương án khác:
[ADR-020](https://github.com/devetai/watlas/blob/main/docs/decisions/ADR-020-contribution-gates.md).

| Bước | Ai | Xong khi | Điều chặn |
| --- | --- | --- | --- |
| 1. Đề xuất | Tác giả | Maintainer đồng ý trong issue | Bản ghi review phải nêu số issue, hoặc `maintainer` khi chính maintainer khởi xướng, ví dụ sửa lỗi nhỏ |
| 2. Bản nháp | Tác giả | Không còn TODO | `placeholder` và các quy tắc cấu trúc |
| 3. Tự kiểm tra | Tác giả, CI | `content:lint` đạt | CI của kho nội dung, chạy bộ kiểm tra của nhánh chính |
| 4. Review kỹ thuật | Reviewer khác tác giả | Đã đi hết nhánh, chạy lệnh, mở nguồn | Người review phải khác tác giả |
| 5. Review biên tập | Người thứ ba | Hữu ích, đúng tiêu chuẩn, không trùng | Phải khác cả hai người trên |
| 6. Chấp nhận | Maintainer | Gộp vào `main` của kho nội dung | Chỉ người trong `maintainers.json`; lệnh nhập chỉ nhận trạng thái mà `main` đã từng có |
| 7. Nhập bản chụp | Maintainer | Commit vào kho nền tảng | Cổng nội dung, xem bên dưới |
| 8. Phát hành | CI, máy chủ | Bản đang chạy khớp bản đã kiểm tra | `build:vercel` tự dừng nếu có chữ chưa được review |

Mục mới gồm nhiều workflow thì chia lô: thường năm, tối đa mười.

## Hai người review là ai

Tác giả, reviewer kỹ thuật và reviewer biên tập là ba người khác nhau. Reviewer có thể là trợ lý AI chạy độc lập, ghi
rõ là `ai:<tên>`; khi đó maintainer chấp nhận bài chịu trách nhiệm về kết quả. Tác giả và người chấp nhận luôn là người.

## Dành cho maintainer: nhập một bản nội dung

Chạy trong kho nền tảng, trên một nhánh mới từ `main`, với bản clone đầy đủ của kho nội dung ở bên cạnh.

1. Cập nhật kho nội dung và lấy đúng commit đã chấp nhận. So commit này với trang GitHub của kho nội dung.

   ```sh
   git -C ../watlas-workflows fetch origin
   git -C ../watlas-workflows rev-parse origin/main
   ```

2. Nhập. Lệnh từ chối commit không thuộc `main`, nội dung không đạt tiêu chuẩn, trang bị xóa, và đường đi bị đổi mà
   không khai báo. Nếu lệnh báo `Readers lose saved progress`, dừng lại và xin chủ dự án đồng ý trong issue. Khi từ chối,
   không tệp nào bị đổi.

   ```sh
   pnpm content:import ../watlas-workflows <commit>
   ```

3. Đọc `git add content-release && git diff --cached content-release`. Thiếu `git add` thì tệp mới không hiện ra. Đây là lần cuối nhìn thấy đúng những gì sẽ lên trang.
4. Ghi lại review cho những mã mà lệnh nhập liệt kê, mỗi nhóm cùng tác giả, reviewer, ngày và mức rủi ro một lệnh. `discovery.json` là phần chữ của bộ sưu tập và hướng dẫn.

   ```sh
   pnpm content:stamp <mã...> --batch=<lô> --risk=<low|medium|high> --technical=<ngày> --editorial=<ngày> --review-by=<ngày> --author=<tài khoản> --technical-by=<tài khoản> --editorial-by=<tài khoản> --accepted-by=<maintainer> --proposal=<kho>#<số>
   ```

   Chỉ ghi những gì đã thật sự diễn ra. Bản ghi là công khai: dùng tài khoản GitHub, không ghi tên thật hay email.
5. Chạy `pnpm check`, rồi commit, sau đó
   `pnpm content:gate --base=origin/main --source=../watlas-workflows`.
6. Khi bước 5 đạt, đẩy thẳng lên `main` một commit chỉ chứa nội dung, và báo cáo trong `docs/delivery/` nếu cần, theo mục
   “Publishing to main” của [AGENTS.md](../../AGENTS.md). Bài của người ngoài vẫn đi qua pull request, gộp khi `verify` xanh.

## Cổng nội dung

`pnpm content:gate` so hai phiên bản và chỉ cho qua khi:

- mỗi chữ thay đổi có bản ghi review khớp đúng nội dung, đủ người, nêu maintainer chấp nhận, ngày hợp lệ;
- nội dung khớp `release.json` và đi kèm commit nguồn mới; với `--source=`, nội dung còn phải giống hệt commit đó
  trên `main` của kho nội dung;
- pull request không đồng thời sửa công cụ, quy tắc, CI hay danh sách maintainer;
- không mất trang, phiên bản có tăng, và không âm thầm làm mất tiến độ đã lưu. Khi `progressVersion` tăng, cổng báo
  rằng cần chủ dự án đồng ý;
- không ai thêm ngoại lệ cho mình.

Quay lại đúng một bản đã phát hành trước đó bằng `git revert` được phép: chữ và review của bản đó đã có sẵn.
Khi đó cổng ghi rõ là bản khôi phục và không so lại với kho nội dung.

CI chạy cổng trên mọi pull request và trên `main`, nhưng không thấy kho nội dung, và một pull request có thể sửa cả CI.
Vì vậy **trước khi gộp một pull request nội dung, maintainer bắt buộc chạy** lệnh sau bằng công cụ của `main`. Lệnh đọc
pull request như dữ liệu, không chạy mã trong đó. Đọc mọi dòng `NOTICE`:

```sh
git switch main && git pull
git fetch origin pull/<số>/head
pnpm content:gate --base=origin/main --head=FETCH_HEAD --source=../watlas-workflows
```

Tương tự, với một pull request của kho nội dung mà bạn không chắc, chạy từ bản `main` của kho đó:
`pnpm content:lint --content=<bản tải về>/content`, `pnpm content:compare --base=content --content=<bản tải về>/content`.

## Giới hạn cần biết

- Người có quyền ghi vào `main` vẫn có thể đẩy thẳng một bản ghi review giả. Điều đó để lại dấu vết công khai nhưng
  không bị chặn, cho tới khi chủ dự án bật bảo vệ nhánh và bắt buộc `verify`.
- Không có `--source=`, một pull request có thể tự bịa commit nguồn, người review và người chấp nhận mà cổng vẫn xanh.
  Bước maintainer chạy ở trên chặn việc đó.
- Bản ghi là lời khai. Nó cho biết ai chịu trách nhiệm, không chứng minh việc review đã kỹ.
