# Hệ thống Quản lý Sân Thể thao

Website quản lý một trung tâm thể thao đa sân, đa môn (cầu lông, pickleball, …) của một doanh nghiệp:
đặt sân online và tại quầy, thanh toán, F&B, cho thuê dụng cụ, sự cố, chốt ca và báo cáo.

Đồ án môn SE100.R11 – Phương pháp phát triển phần mềm hướng đối tượng, Nhóm 8, UIT.

Thành viên: Huỳnh Đăng Khoa (trưởng nhóm), Nguyễn Văn Sỹ, Hồ Quốc Thái, Nguyễn Phúc Thịnh, Huỳnh Đăng Hiệp.

## Tài liệu

| Tài liệu                             | Nội dung                                                                                |
| ------------------------------------ | --------------------------------------------------------------------------------------- |
| [docs/dac-ta.md](docs/dac-ta.md)     | Đặc tả: phạm vi, yêu cầu P0/P1/P2, quy tắc nghiệp vụ, ca kiểm thử, điều kiện hoàn thành |
| [docs/ke-hoach.md](docs/ke-hoach.md) | Kế hoạch 3 tuần, phân công, danh sách issue                                             |
| [docs/bao-cao/](docs/bao-cao/)       | Báo cáo lần 1 (bản gốc)                                                                 |
| [CONTRIBUTING.md](CONTRIBUTING.md)   | Quy trình issue → nhánh → PR → merge                                                    |
| [AGENTS.md](AGENTS.md)               | Quy tắc cho AI (Claude, Copilot, Codex…) khi viết mã trong repo                         |

Bản đặc tả và kế hoạch gốc (luôn mới nhất) nằm trên Claude; file trong `docs/` là bản sao.

## Công nghệ

Next.js 16 (App Router, TypeScript) · Supabase (Postgres, Auth, Realtime, pg_cron) · Tailwind CSS 4 ·
Vitest · Playwright · GitHub Actions · Vercel.

## Cấu trúc thư mục

```
app/            Giao diện và route (Next.js App Router)
domain/         Lớp miền: quy tắc nghiệp vụ thuần TypeScript + unit test
e2e/            Test end-to-end Playwright (ca T1–T16)
docs/           Đặc tả, kế hoạch, báo cáo
scripts/github/ Script tạo nhãn, milestone, issue trên GitHub
lib/supabase/   Client Supabase cho trình duyệt, máy chủ và proxy (làm mới phiên)
supabase/       Cấu hình CLI, migration, seed.sql
proxy.ts        Proxy Next.js 16 (thay middleware): làm mới phiên đăng nhập
```

## Chạy trên máy

Yêu cầu: Node.js 22 trở lên, npm. Supabase có hai cách chạy:

**Cách A – Supabase local (cần Docker Desktop đang chạy):**

```bash
npm install
npm run db:start             # in ra API URL và anon key
cp .env.example .env.local   # dán API URL vào NEXT_PUBLIC_SUPABASE_URL, anon key vào NEXT_PUBLIC_SUPABASE_ANON_KEY
npm run db:reset             # chạy migration + seed.sql
npm run dev                  # http://localhost:3000
```

**Cách B – dự án Supabase cloud của nhóm (không cần Docker):** xin trưởng nhóm file `.env` (hoặc chạy
`npx vercel env pull .env` nếu đã được mời vào dự án Vercel), rồi `npm run dev`.

## Supabase

| Lệnh                           | Việc                                                |
| ------------------------------ | --------------------------------------------------- |
| `npm run db:start` / `db:stop` | Bật/tắt Supabase local (Docker)                     |
| `npm run db:migration <ten>`   | Tạo file migration mới trong `supabase/migrations/` |
| `npm run db:reset`             | Dựng lại DB local từ migration + `seed.sql`         |
| `npm run db:push`              | Đẩy migration lên dự án cloud đã `supabase link`    |
| `npm run db:types`             | Sinh kiểu TypeScript từ schema local                |

Nhóm dùng **một** dự án Supabase cloud (`hxgziijehasqraxsvjww`) cho cả lúc code lẫn demo; Vercel đã nối sẵn
và cấp biến môi trường. Liên kết CLI một lần: `npx supabase login` rồi
`npx supabase link --project-ref hxgziijehasqraxsvjww`.

Vì chỉ có một cơ sở dữ liệu:

- Chỉ đẩy migration (`npm run db:push`) sau khi PR chứa nó đã merge vào `dev`, và chỉ một người đẩy (trưởng nhóm).
- Thử nghiệm phá dữ liệu (xóa hàng loạt, sửa schema tay) làm trên Supabase local, không làm trên cloud.
- Trước ngày demo, nạp lại dữ liệu sạch: `npx supabase db reset --linked` (xóa toàn bộ dữ liệu cloud rồi
  chạy lại migration + `seed.sql`).
  Không sửa migration đã merge; sửa sai bằng migration mới.

| Lệnh             | Việc                                                         |
| ---------------- | ------------------------------------------------------------ |
| `npm run dev`    | Chạy máy chủ phát triển                                      |
| `npm run check`  | Lint + typecheck + unit test (chạy trước khi mở PR)          |
| `npm test`       | Unit test Vitest cho `domain/`                               |
| `npm run e2e`    | Test Playwright (lần đầu: `npx playwright install chromium`) |
| `npm run format` | Định dạng mã bằng Prettier                                   |
| `npm run build`  | Build production                                             |

## Thiết lập GitHub (làm một lần)

Xem [scripts/github/README.md](scripts/github/README.md): một lệnh tạo repo, nhãn, 4 milestone và toàn bộ
issue trong kế hoạch.
