# Thiết lập GitHub

`setup.mjs` tạo (hoặc cập nhật) trên GitHub: repo, 19 nhãn, 4 milestone, 53 issue từ `issues.json`,
mời thành viên, và tùy chọn bảng GitHub Projects và bảo vệ nhánh `main`.
Chạy lại nhiều lần được: thứ gì đã có thì bỏ qua (issue nhận diện bằng tiền tố `[1.9]` trong tiêu đề).

## Các bước

1. Cài [GitHub CLI](https://cli.github.com) và đăng nhập:

   ```bash
   gh auth login
   gh auth refresh -s project   # chỉ cần nếu dùng --project
   ```

2. Điền tên GitHub của từng người vào `team.json` (để trống thì issue không được gán).

3. Cài mẫu GitHub (CI, mẫu PR, mẫu issue) vào `.github/`, rồi commit code hiện tại (repo sẽ được đẩy lên nguyên trạng):

   ```bash
   node scripts/github/install-templates.mjs
   git add -A
   git commit -m "Thiết lập repo: tài liệu, tooling, CI, mẫu GitHub"
   ```

4. Xem trước, rồi chạy thật:

   ```bash
   node scripts/github/setup.mjs --create --project --protect --dry-run
   node scripts/github/setup.mjs --create --project --protect
   ```

   - `--create`: tạo repo **private** tên giống thư mục và đẩy code (`--public` để công khai,
     `--repo owner/ten` để đặt tên khác). Repo đã có thì bỏ `--create`, dùng `--repo owner/ten`.
   - `--project`: tạo bảng Projects và thêm mọi issue. Sau đó thêm cột "Review" trong cài đặt trường Status.
   - `--protect`: bắt buộc PR + 1 duyệt + CI xanh trên `main`. Repo private dùng gói GitHub Free không hỗ trợ;
     hãy để repo public hoặc dùng GitHub Education (Pro miễn phí cho sinh viên).

5. Khi các thành viên đã nhận lời mời, chạy lại lệnh (không `--create`) để gán issue cho họ.

## Sửa danh sách issue

Sửa `issues.json` (mỗi issue: `id`, `title`, `owner` là khóa trong `team.json`, `codes`, `priority`,
`milestone`, `deps`, `acceptance`, `tests`) rồi chạy lại script: issue mới được tạo, issue cũ giữ nguyên.
