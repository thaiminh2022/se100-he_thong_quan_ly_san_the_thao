# Hệ thống Quản lý Sân Thể thao

Website quản lý một trung tâm thể thao đa sân, đa môn (cầu lông, pickleball, tennis) của một doanh nghiệp:
đặt sân online và tại quầy, thanh toán, F&B, cho thuê dụng cụ, sự cố, chốt ca và báo cáo.

Đồ án môn SE100.R11 – Phương pháp phát triển phần mềm hướng đối tượng, Nhóm 8, UIT.

Thành viên: Huỳnh Đăng Khoa (trưởng nhóm), Nguyễn Văn Sỹ, Hồ Quốc Thái, Nguyễn Phúc Thịnh, Huỳnh Đăng Hiệp.

**Bản demo:** <https://se100-he-thong-quan-ly-san-the-thao.vercel.app> (tài khoản ở mục
[Tài khoản thử nghiệm](#tài-khoản-thử-nghiệm--dữ-liệu-mẫu)).

## Tài liệu

| Tài liệu                                                                 | Nội dung                                                                                |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| [docs/dac-ta.md](docs/dac-ta.md)                                         | Đặc tả: phạm vi, yêu cầu P0/P1/P2, quy tắc nghiệp vụ, ca kiểm thử, điều kiện hoàn thành |
| [docs/ke-hoach.md](docs/ke-hoach.md)                                     | Kế hoạch 3 tuần, phân công, danh sách issue                                             |
| [docs/bao-cao-phan-tich-thiet-ke.md](docs/bao-cao-phan-tich-thiet-ke.md) | Báo cáo phân tích thiết kế: use case, biểu đồ lớp, trạng thái, trình tự, sơ đồ dữ liệu  |
| [docs/huong-dan-su-dung/](docs/huong-dan-su-dung/README.md)              | Hướng dẫn sử dụng, mỗi vai trò một trang, có ảnh chụp màn hình                          |
| [docs/bao-cao-kiem-thu.md](docs/bao-cao-kiem-thu.md)                     | Báo cáo kiểm thử: kết quả T1–T16 và các cổng kiểm chứng                                 |
| [docs/kich-ban-demo.md](docs/kich-ban-demo.md)                           | Kịch bản demo 20 phút theo 6 luồng; slide ở [docs/slide/](docs/slide/)                  |
| [docs/tong-duyet-demo.md](docs/tong-duyet-demo.md)                       | Danh sách kiểm tra tổng duyệt demo và quay video dự phòng                               |
| [docs/t16-du-lieu-mau.md](docs/t16-du-lieu-mau.md)                       | Tài khoản thử nghiệm, quy mô dữ liệu mẫu và số liệu đối chiếu tính tay cho T16          |
| [docs/trang-thai-milestone-4.md](docs/trang-thai-milestone-4.md)         | Cổng sẵn sàng phát hành Milestone 4 (milestone 1–3: `docs/trang-thai-milestone-*.md`)   |
| [docs/bao-cao/](docs/bao-cao/)                                           | Báo cáo lần 1 (bản gốc)                                                                 |
| [CONTRIBUTING.md](CONTRIBUTING.md)                                       | Quy trình issue → nhánh → PR → merge                                                    |
| [AGENTS.md](AGENTS.md)                                                   | Quy tắc cho AI (Claude, Copilot, Codex…) khi viết mã trong repo                         |

Bản đặc tả và kế hoạch gốc (luôn mới nhất) nằm trên Claude; file trong `docs/` là bản sao.

## Công nghệ

Next.js 16 (App Router, TypeScript) · Supabase (Postgres, Auth, Realtime, pg_cron) · Tailwind CSS 4 ·
Vitest · Playwright · GitHub Actions · Vercel.

## Cấu trúc thư mục

```
app/            Giao diện và route (Next.js App Router)
components/     Thành phần giao diện dùng chung
domain/         Lớp miền: quy tắc nghiệp vụ thuần TypeScript + unit test
e2e/            Test end-to-end Playwright (Desktop + Mobile)
docs/           Đặc tả, kế hoạch, báo cáo, dữ liệu mẫu và trạng thái milestone
scripts/github/ Script tạo nhãn, milestone, issue trên GitHub
lib/            Client Supabase, xác thực phiên, đặt sân, quản lý và webhook thanh toán
supabase/       Cấu hình CLI, migration, seed.sql
proxy.ts        Proxy Next.js 16 (thay middleware): làm mới phiên đăng nhập
```

## Chạy trên máy (< 10 phút, N10)

Yêu cầu: **Node.js 22+**, **npm**, **Git**, và **Docker Desktop** đang chạy (nếu dùng Cách A).
Supabase CLI đã nằm trong `devDependencies`, không cần cài riêng (gọi bằng `npx supabase` hoặc các lệnh `npm run db:*`).

Kiểm tra nhanh trước khi bắt đầu:

```bash
node -v        # >= v22
docker info    # phải in thông tin máy chủ, không báo "cannot connect"
```

Thời gian đo được trên máy đã có sẵn ảnh Docker: `npm run db:start` ≈ 25 giây, `npm run db:reset` ≈ 20 giây.
Lần đầu trên máy sạch, `db:start` phải tải ảnh Docker của Supabase (vài GB): đây là bước tốn thời gian nhất,
nên chạy nó trước, rồi làm `npm install` trong lúc chờ.

### Cách A – Supabase local (khuyên dùng khi phát triển & chạy test)

```bash
# 1. Cài dependencies
npm install

# 2. Khởi động Supabase local (Postgres, Auth, Realtime, Studio)
npm run db:start             # in ra API URL, anon key và service_role key (xem lại bằng: npx supabase status)

# 3. Tạo .env.local từ .env.example và điền đủ 4 biến môi trường
cp .env.example .env.local   # Windows PowerShell: Copy-Item .env.example .env.local
```

Mở `.env.local` và điền các giá trị lấy từ `npm run db:start` / `npx supabase status`:

- `NEXT_PUBLIC_SUPABASE_URL`: API URL local (mặc định `http://127.0.0.1:54321`)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: `anon` / publishable key local
- `SUPABASE_SERVICE_ROLE_KEY`: `service_role` / secret key local _(chỉ chạy phía máy chủ)_
- `PAYMENT_WEBHOOK_SECRET`: chuỗi bí mật bất kỳ dùng cho chữ ký HMAC-SHA256 webhook giả lập trên máy (ví dụ sinh bằng `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
- Tùy chọn trên máy: `RESEND_API_KEY`, `EMAIL_FROM` (gửi email thật; để trống thì email được ghi vào `nhat_ky_thong_bao` ở trạng thái `cho_gui`, không gửi đi), `CRON_SECRET` (gọi tay `/api/cron/nhac-lich`), `NEXT_PUBLIC_SITE_URL` (mặc định `http://localhost:3000`)

Sau khi điền `.env.local`, nạp schema + dữ liệu mẫu và sinh kiểu TypeScript:

```bash
# 4. Chạy toàn bộ migration + supabase/seed.sql (20 sân, 5 nhân viên, 30 khách, 100 lượt đặt)
npm run db:reset

# 5. Sinh lại kiểu TypeScript từ schema local
npm run db:types

# 6. Chạy ứng dụng tại http://localhost:3000
npm run dev
```

### Cách B – Dự án Supabase cloud của nhóm (không cần Docker)

Xin trưởng nhóm cấu hình `.env.local` (hoặc chạy `npx vercel env pull .env.local` nếu đã được mời vào dự án Vercel), sau đó chạy `npm run dev`.

> Lưu ý: Không thử nghiệm phá dữ liệu hoặc sửa schema tay trên Supabase cloud; mọi thử nghiệm chạy trên Supabase local.

## Tài khoản thử nghiệm & Dữ liệu mẫu

`npm run db:reset` nạp sẵn dữ liệu mẫu từ `supabase/seed.sql` (chi tiết và số liệu đối chiếu `T16` xem tại [docs/t16-du-lieu-mau.md](docs/t16-du-lieu-mau.md)):

- **Mật khẩu chung:** `MatKhau123!`
- **Nhân viên (5 vai trò):**
  - Chủ trung tâm: `chutrungtam@test.local`
  - Lễ tân: `letan@test.local`
  - Kế toán: `ketoan@test.local`
  - Quản lý vật tư: `vattu@test.local`
  - Nhân viên vệ sinh: `vesinh@test.local`
- **Khách hàng (30 tài khoản):** `khach01@test.local` … `khach30@test.local`

## Các lệnh thường dùng

| Lệnh                   | Việc                                                                               |
| ---------------------- | ---------------------------------------------------------------------------------- |
| `npm run dev`          | Chạy máy chủ phát triển (`http://localhost:3000`)                                  |
| `npm run check`        | Lint + typecheck + unit test (chạy trước khi mở PR)                                |
| `npm test`             | Unit test Vitest cho `domain/` và `lib/`                                           |
| `npm run e2e`          | Test Playwright (`desktop` & `mobile`; lần đầu: `npx playwright install chromium`) |
| `npm run format`       | Định dạng mã bằng Prettier                                                         |
| `npm run format:check` | Kiểm tra định dạng Prettier                                                        |
| `npm run build`        | Build production (`cacheComponents: true`)                                         |
| `npm run db:start`     | Bật Supabase local (Docker)                                                        |
| `npm run db:stop`      | Tắt Supabase local                                                                 |
| `npm run db:migration` | Tạo file migration mới trong `supabase/migrations/`                                |
| `npm run db:reset`     | Dựng lại DB local từ migration + `supabase/seed.sql`                               |
| `npm run db:push`      | Đẩy migration lên dự án cloud đã `supabase link`                                   |
| `npm run db:types`     | Sinh kiểu TypeScript từ schema local vào `lib/supabase/database.types.ts`          |

## Triển khai Production (Vercel + Supabase Cloud)

### 1. Biến môi trường trên Vercel (`W1`, `W5`)

Trong **Vercel → Project Settings → Environment Variables**, khai báo các biến sau (tuyệt đối **không** lưu giá trị khóa thật vào Git hoặc tài liệu):

| Biến                            | Phạm vi              | Lưu ý bảo mật (`W5`)                                                                                      |
| ------------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | Browser & Server     | URL dự án Supabase cloud (`https://<project-ref>.supabase.co`)                                            |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser & Server     | Anon/Publishable key công khai (được bảo vệ bởi RLS)                                                      |
| `SUPABASE_SERVICE_ROLE_KEY`     | **Chỉ phía máy chủ** | **Không** thêm tiền tố `NEXT_PUBLIC_`; chỉ đọc trong `lib/supabase/admin.ts` (`server-only`)              |
| `PAYMENT_WEBHOOK_SECRET`        | **Chỉ phía máy chủ** | **Không** thêm tiền tố `NEXT_PUBLIC_`; dùng ký/xác thực HMAC-SHA256 webhook (`/api/thanh-toan/webhook`)   |
| `CRON_SECRET`                   | **Chỉ phía máy chủ** | Xác thực Bearer khi `pg_cron` gọi `/api/cron/nhac-lich` (C8); khớp secret `se100_cron_secret` trong Vault |
| `RESEND_API_KEY`, `EMAIL_FROM`  | **Chỉ phía máy chủ** | Gửi email xác nhận / nhắc lịch thật qua Resend (W3)                                                       |
| `NEXT_PUBLIC_SITE_URL`          | Browser & Server     | URL production, dùng tạo liên kết trong email                                                             |

Mỗi PR gửi vào nhánh `dev` tự động tạo bản **Vercel Preview** để kiểm thử trước khi duyệt merge.

### 2. Cấu hình Supabase Auth Redirect URLs (`#4`, `#5`)

Trong **Supabase Dashboard → Authentication → URL Configuration**:

- **Site URL:** đặt là URL HTTPS production chính thức trên Vercel (ví dụ `https://<ten-du-an>.vercel.app`).
- **Redirect URLs:** thêm đầy đủ các mẫu URL được phép chuyển hướng sau đăng ký/đăng nhập/đặt lại mật khẩu:
  - Production: `https://<ten-du-an>.vercel.app/**`
  - Vercel Preview: `https://<ten-du-an>-*.vercel.app/**`
  - Phát triển local: `http://127.0.0.1:3000/**` và `http://localhost:3000/**`

### 3. Đẩy migration lên Supabase Cloud (`W2`)

Nhóm dùng **một** dự án Supabase cloud (`hxgziijehasqraxsvjww`) cho phát triển chung và demo. Liên kết CLI một lần:

```bash
npx supabase login
npx supabase link --project-ref hxgziijehasqraxsvjww
```

Quy tắc vận hành DB cloud:

- Chỉ đẩy migration (`npm run db:push`) **sau khi** PR chứa migration đã qua CI xanh và được **merge vào nhánh `dev`**, và **chỉ một người thực hiện (trưởng nhóm)**.
- **Không sửa migration đã merge**; nếu cần chỉnh sửa schema, tạo migration mới bằng `npm run db:migration <ten>`.
- Trước ngày demo, trưởng nhóm có thể nạp lại dữ liệu mẫu sạch bằng `npx supabase db reset --remote` (lệnh này xóa toàn bộ dữ liệu cloud rồi chạy lại migration + `supabase/seed.sql`).

### 4. Kiểm chứng trước khi bàn giao (`W6`)

```bash
# Kiểm tra mã nguồn và build production
npm run format:check
npm run check
npm run build

# Kiểm tra E2E trên local Supabase (Desktop + Mobile)
npm run db:reset
npx playwright install chromium   # chỉ cần chạy lần đầu
npm run e2e

# Kiểm tra E2E chỉ đọc trên URL Vercel / Production (không ghi dữ liệu)
PLAYWRIGHT_BASE_URL=https://<ten-du-an>.vercel.app npm run e2e:safe
```

## Khắc phục sự cố thường gặp

| Hiện tượng                                                            | Cách xử lý                                                                                                           |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `npm run db:start` báo `failed to connect to the docker API`          | Mở Docker Desktop, đợi biểu tượng chuyển sang "running" rồi chạy lại                                                 |
| `db:start` báo cổng `54321`/`54322` đã bị dùng                        | Một dự án Supabase khác đang chạy: `npx supabase stop --project-id <ten>` hoặc tắt container cũ trong Docker Desktop |
| Trang báo lỗi thiếu `NEXT_PUBLIC_SUPABASE_URL` / không đăng nhập được | Kiểm tra `.env.local` đủ 4 biến bắt buộc, khóa lấy từ `npx supabase status`; khởi động lại `npm run dev`             |
| Đăng nhập tài khoản mẫu báo sai mật khẩu                              | Dữ liệu mẫu chưa nạp: chạy `npm run db:reset`                                                                        |
| Thanh toán giả lập báo thiếu `PAYMENT_WEBHOOK_SECRET`                 | Điền chuỗi bí mật bất kỳ vào `.env.local` rồi khởi động lại `npm run dev`                                            |
| `npm run e2e` báo thiếu trình duyệt                                   | `npx playwright install chromium`                                                                                    |
| Typecheck lỗi kiểu bảng/RPC sau khi kéo migration mới                 | `npm run db:reset && npm run db:types`                                                                               |

## Thiết lập GitHub (làm một lần)

Xem [scripts/github/README.md](scripts/github/README.md): một lệnh tạo repo, nhãn, 4 milestone và toàn bộ
issue trong kế hoạch.
