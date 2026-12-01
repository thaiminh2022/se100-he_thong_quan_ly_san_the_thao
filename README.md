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
supabase/       Migration và seed (tạo ở issue 1.2)
```

## Chạy trên máy

Yêu cầu: Node.js 22 trở lên, npm.

```bash
npm install
cp .env.example .env.local   # rồi điền khóa Supabase (sau issue 1.2)
npm run dev                  # http://localhost:3000
```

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
