# Đóng góp nội dung

> Dự án **chưa nhận bài viết** của người ngoài, vì kho nội dung chưa công khai. Bạn vẫn có thể
> [đề xuất ý tưởng hoặc báo lỗi](https://github.com/devetai/watlas/issues/new/choose).

1. Mở issue đề xuất và chờ đồng ý.
2. Soạn theo [hướng dẫn](docs/community/WORKFLOW_AUTHORING.md).
3. Mở pull request chỉ chứa nội dung, điền đủ mẫu.
4. Qua hai lượt review theo [danh sách kiểm tra](docs/community/REVIEW_CHECKLIST.md).
5. Maintainer chấp nhận, rồi nhập vào trang web theo [quy trình](docs/community/CONTRIBUTION_PIPELINE.md).

## Quyền đối với phần bạn viết

Bạn giữ bản quyền và đóng góp theo giấy phép của kho: bài viết CC BY-SA 4.0, mã mẫu và prompt MIT-0, công cụ MIT
([LICENSE](LICENSE)). Mỗi commit có dòng ký, nghĩa là bạn xác nhận [DCO](DCO): bạn có quyền đóng góp phần đó.

Dòng ký ghi tên và email của tác giả commit, và **ở lại công khai trong lịch sử**. Bạn có thể dùng tên tài khoản GitHub và
địa chỉ no-reply (GitHub → Settings → Emails). Đặt trước commit đầu tiên:

```sh
git config user.name "ten-tai-khoan"
git config user.email "123+ten-tai-khoan@users.noreply.github.com"
git commit -s -m "Thêm workflow …"
```

Kiểm tra tự động dừng khi một commit thiếu dòng ký của tác giả. Nếu quên ký hoặc vừa đổi email, chạy lệnh sau trên nhánh
chỉ có commit của bạn, rồi đẩy lại nhánh đó:

```sh
git rebase main --exec "git commit --amend --no-edit --reset-author -s"
```

Vai trò, ghi công, bản quyền, trùng lặp và ngừng sử dụng: [quản trị nội dung](docs/community/GOVERNANCE.md).
Mọi người tham gia tuân theo [quy tắc ứng xử](CODE_OF_CONDUCT.md).
