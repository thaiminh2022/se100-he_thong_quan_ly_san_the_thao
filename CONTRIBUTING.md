# Quy trình làm việc

Mọi thay đổi đi theo: **issue → nhánh từ `dev` → PR vào `dev` → review → squash merge**.

| Nhánh    | Vai trò                                                                 |
| -------- | ----------------------------------------------------------------------- |
| `main`   | Bản ổn định, triển khai lên URL demo. Chỉ nhận PR từ `dev` (có ruleset) |
| `dev`    | Nhánh tích hợp hằng ngày. Mọi PR tính năng/sửa lỗi nhắm vào đây         |
| `feat/…` | Một issue một nhánh, tách từ `dev`                                      |

Trưởng nhóm mở PR `dev → main` ở mỗi cổng milestone (07/12, 14/12, 18/12) hoặc khi cần cập nhật bản demo.

## 1. Nhận issue

- Vào bảng GitHub Projects, lấy issue của mình ở cột Todo (đúng milestone tuần hiện tại, ưu tiên P0 trước).
- Kéo sang In progress. Nếu issue phụ thuộc issue chưa xong, gắn nhãn `blocked` và báo trong nhóm.

## 2. Tạo nhánh

```bash
git switch dev && git pull
git switch -c feat/C4-doi-lich      # tính năng
git switch -c fix/D3-sai-so-du      # sửa lỗi
```

## 3. Làm

- Đọc `docs/dac-ta.md` phần mã yêu cầu của issue. Viết test từ tiêu chí nghiệm thu trước.
- Dùng AI: dán nội dung issue + đường dẫn `docs/dac-ta.md` + `AGENTS.md` vào prompt.
- Trước khi commit: `npm run format && npm run check`.

## 4. Mở PR

```bash
git push -u origin feat/C4-doi-lich
gh pr create --base dev --fill    # hoặc mở trên GitHub, chọn base là dev
```

- Tiêu đề: `C4: Dời lịch`. Điền mẫu PR (tự hiện). Thân có `Closes #12`.
- GitHub chỉ tự đóng issue khi PR merge vào `main`. Sau khi PR vào `dev` được merge, tự đóng issue
  (hoặc kéo sang Done); `Closes #12` vẫn giúp liên kết PR với issue.
- Chờ CI xanh và Vercel Preview. Tự thử trên Preview trước khi nhờ duyệt.
- Kéo issue sang cột Review.

## 5. Duyệt PR (trong 12 giờ)

Người duyệt kiểm tra:

- Đúng tiêu chí nghiệm thu trong issue/đặc tả, thử trên Vercel Preview.
- Quy tắc nghiệp vụ nằm trong `domain/`, có test.
- Không lộ khóa bí mật, không tắt rule lint, không `any` vô cớ.
- Migration không sửa migration cũ.

## 6. Merge

- Squash merge vào `dev`, xóa nhánh, đóng issue.
- PR có migration: rebase lên `dev` mới nhất ngay trước khi merge.
- PR `dev → main` dùng merge commit (không squash) để giữ lịch sử từng tính năng.

## Mốc

| Milestone | Hạn   | Cổng                                 |
| --------- | ----- | ------------------------------------ |
| Tuần 1    | 07/12 | Đặt sân + trả cọc chạy trên URL thật |
| Tuần 2    | 14/12 | 100% P0                              |
| Tuần 3    | 18/12 | Đóng băng tính năng                  |
| Bàn giao  | 21/12 | Demo                                 |

Sau 18/12 chỉ merge PR sửa lỗi (nhãn `bug`).
