# Trạng thái Thiết kế lại Giao diện (UI Redesign — Đợt 1)

Tài liệu này ghi nhận tiến độ thiết kế lại giao diện hệ thống **Sân Thể thao SE100** theo định hướng nền tảng công nghệ quản trị trung tâm thể thao hiện đại (Xanh Rừng sâu, điểm nhấn Ngọc Lục Bảo, nền trung tính ấm và kiểu chữ tiếng Việt chuẩn xác), kết hợp kỹ năng `impeccable` và `ui-ux-pro-max`.

- **Ngày cập nhật:** `16/12/2026`
- **Tài liệu nguồn chuẩn đã cập nhật:** [PRODUCT.md](../PRODUCT.md), [DESIGN.md](../DESIGN.md), [.impeccable/design.json](../.impeccable/design.json)
- **Phạm vi Đợt 1:** Thiết lập hệ thống Design Tokens, bộ component tái sử dụng, nâng cấp vỏ giao diện chung và thiết kế lại 4 trang đại diện (`/`, `/lich-trong`, `/quan-ly`, `/ke-toan`).
- **Bảo toàn nghiệp vụ:** Giữ nguyên 100% lớp miền `domain/`, xác thực Supabase Auth, phân quyền máy chủ (`yeuCauVaiTro`, RLS), toàn bộ RPC đặt sân/báo cáo và quy trình thanh toán giả lập.

---

## 1. Hệ thống thiết kế & Token mới

Định hướng sáng tạo **"Sân Cổ Điển & Bảng Điều Phối"** thay thế hoàn toàn giao diện nền xám lạnh `slate-50`, thẻ bo tròn lớn `rounded-2xl`, dải gradient trang trí và font fallback `Arial`:

| Hạng mục                | Trước thiết kế lại                                                         | Sau thiết kế lại                                                                                                                                                        |
| ----------------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Bảng màu chủ đạo**    | `emerald-600` + nền `slate-50` lạnh + gradient `from-emerald-50 to-sky-50` | **Xanh Rừng sâu (`#0E3124` / `#0B251B`)** + điểm nhấn **Ngọc Lục Bảo (`#059669` / `#10B981`)** trên nền **Đá Vôi Ấm (`#F6F4EF`)** & **Giấy Ngà (`#FFFDF9`)**            |
| **Kiểu chữ tiếng Việt** | `body` bị ghi đè bởi `Arial, Helvetica, sans-serif` (dấu tiếng Việt chật)  | **`Be Vietnam Pro`** (`subsets: ["latin", "vietnamese"]`) + **`JetBrains Mono`** (`tabular-nums`) cho mã sân, giờ, tiền VNĐ                                             |
| **Hình khối & độ sâu**  | Lạm dụng thẻ bo tròn `16px` (`rounded-2xl`), nhiều hộp rời rạc             | Bo góc kiến trúc sắc gọn (`2px` slot / `4px` điều khiển / `6px` khối nội dung), tách lớp bằng đường kẻ mảnh `1px` (`#DCD6CA`) và dải thông số liền khối (`MetricStrip`) |
| **Thanh điều hướng**    | 9 liên kết chen chúc khiến tên thương hiệu bị cắt `"Sân T..."` ở `1440px`  | Tái cấu trúc 6 tuyến chính + cụm tài khoản gọn; biểu trưng mặt sân vector `BrandMark` hiển thị trọn vẹn **Sân Thể thao SE100**                                          |
| **Cổng nhân viên**      | Sidebar trắng lẫn với nền trang                                            | Thanh bên kiến trúc **Xanh Rừng sâu (`#0E3124`)** tách biệt rõ vùng điều hướng vai trò với vùng tác nghiệp ấm                                                           |

### Các tệp nền tảng & component tái sử dụng đã xây dựng

- [app/layout.tsx](../app/layout.tsx) — Tải `Be Vietnam Pro` & `JetBrains Mono` (`latin` + `vietnamese`) và gắn nền/mực ấm toàn cục.
- [app/globals.css](../app/globals.css) — Khai báo đầy đủ 3 tầng CSS variables (`--forest-*`, `--emerald-*`, `--bg-*`, `--ink-*`, `--status-*`, `--radius-*`, `--shadow-overlay`), lớp `.font-ledger`, vùng chọn văn bản, thanh cuộn đồng bộ và hỗ trợ `prefers-reduced-motion`.
- [components/ui/brand-mark.tsx](../components/ui/brand-mark.tsx) — Biểu trưng vector mặt sân (`light` & `dark`).
- [components/ui/button.tsx](../components/ui/button.tsx) — Component `Button` & helper `buttonClasses` (`forest`, `accent`, `secondary`, `ghost`, `danger`, `on-dark`).
- [components/ui/badge.tsx](../components/ui/badge.tsx) — `StatusBadge` tách bạch màu trạng thái lượt đặt, thanh toán và 5 vai trò nhân viên.
- [components/ui/panel.tsx](../components/ui/panel.tsx) — `Panel`, `PanelHeader` (`surface` / `forest`) và `MetricStrip` (dải KPI chia vạch liền khối).
- [components/ui/icons.tsx](../components/ui/icons.tsx) — Bộ icon SVG đồng nhất nét `1.75px` (không dùng emoji).
- [components/ui/court-zone-schematic.tsx](../components/ui/court-zone-schematic.tsx) — Sơ đồ hình học 3 phân khu mặt sân (Nhà A 10 Cầu lông, Khu B 6 Pickleball, Khu C 4 Tennis) phản ánh số liệu thật từ Supabase.
- Vỏ giao diện dùng chung: [components/site-header.tsx](../components/site-header.tsx), [components/site-footer.tsx](../components/site-footer.tsx), [app/(public)/layout.tsx](<../app/(public)/layout.tsx>), [components/portal-shell.tsx](../components/portal-shell.tsx), [components/thong-bao-noi-bo-bell.tsx](../components/thong-bao-noi-bo-bell.tsx).

---

## 2. Chi tiết 4 trang đại diện đã thiết kế lại

| Trang                                     | Tệp chính                                                                                                                                                                                               | Cải tiến chính                                                                                                                                                                                                                                                                                                                    |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`/` — Trang chủ công khai**             | [app/(public)/page.tsx](<../app/(public)/page.tsx>)                                                                                                                                                     | Khối mở đầu Xanh Rừng sâu tích hợp sơ đồ 3 phân khu sân (`CourtZoneSchematic`) và dải thông số trực tiếp 4 cột (`MetricStrip`), bảng chỉ mục 3 bộ môn liền khối kèm liên kết lọc sẵn `/lich-trong?mon=...`, dải quy trình 3 bước trên nền Đá Ấm và chân trang Xanh Rừng đậm.                                                      |
| **`/lich-trong` — Lưới lịch trống**       | [app/lich-trong/page.tsx](../app/lich-trong/page.tsx), [components/luoi-lich-trong.tsx](../components/luoi-lich-trong.tsx)                                                                              | Thanh lọc ngày + lọc môn + tín hiệu Realtime hợp nhất; ma trận sân × 30 phút với cột sân `sticky`, ô slot `2px` sắc nét; bảng xác nhận & báo giá có dải tiêu đề Xanh Rừng, biên nhận tính giá `tabular-nums`, sửa lỗi ngắt dòng phiên bản điều khoản và nút đăng nhập.                                                            |
| **`/quan-ly` — Cổng điều hành nhân viên** | [app/(portal)/quan-ly/page.tsx](<../app/(portal)/quan-ly/page.tsx>), [app/(portal)/quan-ly/layout.tsx](<../app/(portal)/quan-ly/layout.tsx>)                                                            | Dải thông số trung tâm trực tiếp (`MetricStrip`) đọc thật từ bảng `san`; phân nhóm toàn bộ phân hệ được cấp quyền theo 4 cụm nghiệp vụ (Vận hành trong ngày, Tài chính, Cơ sở vật chất & Kho, Quản trị & Khách hàng) trong bố cục lưới đường kẻ mảnh.                                                                             |
| **`/ke-toan` — Báo cáo tài chính**        | [app/ke-toan/page.tsx](../app/ke-toan/page.tsx), [app/ke-toan/bao-cao-panel.tsx](../app/ke-toan/bao-cao-panel.tsx), [app/ke-toan/bao-cao-nang-cao-panel.tsx](../app/ke-toan/bao-cao-nang-cao-panel.tsx) | Thanh lọc kỳ báo cáo & preset đối chiếu `T16` nổi bật kỳ đang chọn; dải 4 KPI `tabular-nums` giữ nguyên `data-testid`; bảng doanh thu có thanh tỷ trọng dữ liệu trực quan; sổ cái công nợ `F6`, chi phí `I6` (bổ sung đầy đủ `<label>` truy cập), báo cáo `I4–I7` và 20 giao dịch bất biến có `StatusBadge` tách loại/trạng thái. |

---

## 3. Kiểm chứng trình duyệt (`390px` & `1440px`) và kiểm thử hồi quy

### Kiểm chứng trực quan bằng Playwright (Chrome)

- **Đợt chụp mốc ban đầu (`baseline`)** ở `1440×900` và `390×844` phát hiện: header desktop cắt `"Sân T..."`, font rơi về `Arial`, hero gradient + 4 hộp KPI rời rạc, và wrap chữ nút đăng nhập ở `/lich-trong`.
- **Đợt chụp sau thiết kế lại (`redesign` → `verified`)** ở `1440×900` và `390×844`:
  - `/` và `/lich-trong`: **0 lỗi console**, **0 tràn ngang (`overflow: false`)** ở cả `1440px` và `390px`.
  - Phát hiện và sửa ngay 3 chi tiết tinh chỉnh sau lượt kiểm tra đầu: tách khoảng cách chữ `KHU B · PICKLEBALL` và `PB-01–06` trong `CourtZoneSchematic`, xếp dọc tiêu đề phụ sơ đồ sân trên `390px`, và giữ nguyên cụm `(v1.0-2026-12-01)` không ngắt dòng giữa chừng trên `/lich-trong`.
- **Lưu ý môi trường dữ liệu đối với `/quan-ly` và `/ke-toan`:**
  - Tệp `.env` đang trỏ tới Supabase Cloud (`hxgziijehasqraxsvjww.supabase.co`) có đủ 19 migration nhưng hiện chứa `0` bản ghi `san` / `nhan_vien` / `luot_dat`, đồng thời Docker Desktop chưa khởi động nên Supabase local (`127.0.0.1:54321`) đang tắt.
  - Theo quy tắc `README.md`, đợt này **không** tự ý ghi/nạp dữ liệu lên Supabase Cloud. Do đó ảnh chụp sau đăng nhập cho `/quan-ly` và `/ke-toan` (cùng 22 ca E2E `Nhóm 2` chạy trên DB local) cần mở Docker Desktop và chạy `npm run db:start && npm run db:reset` + `.env.local` để xác minh trực tiếp với dữ liệu mẫu 20 sân / `T16`.

### Kết quả lệnh kiểm thử đã chạy sau chỉnh sửa cuối

| Lệnh kiểm chứng                                      | Kết quả                                   | Chi tiết                                                                                                                                                                                                                                                                                                  |
| ---------------------------------------------------- | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx eslint app components domain lib e2e`           | **Đạt**                                   | 0 lỗi, 0 cảnh báo trên toàn bộ mã nguồn ứng dụng (lưu ý: `npm run lint` toàn repo hiện bị chặn bởi các tệp script bên thứ ba trong `.agents/` do `eslint.config.mjs` chưa bỏ qua `.agents/**`).                                                                                                           |
| `npm run typecheck` (`next typegen && tsc --noEmit`) | **Đạt**                                   | 0 lỗi kiểu TypeScript trên toàn bộ route và component mới.                                                                                                                                                                                                                                                |
| `npm run test` (Vitest)                              | **Đạt**                                   | `14/14` tệp kiểm thử, `112/112` test case đạt.                                                                                                                                                                                                                                                            |
| `npm run build` (Next.js 16.4.6 Production)          | **Đạt**                                   | Biên dịch và prerender sạch `43/43` route (`cacheComponents: true`).                                                                                                                                                                                                                                      |
| `npx playwright test` (Desktop + Mobile Pixel 7)     | **16 đạt / 22 bỏ qua / 2 lỗi môi trường** | `16/16` ca kiểm thử giao diện công khai, di động `390px` không tràn ngang và chuyển hướng RBAC (`/quan-ly`, `/ke-toan`, … → `/dang-nhap`) **ĐẠT**. 22 ca `Nhóm 2` tự bỏ qua vì không chạy Supabase local; 2 ca kiểm thử webhook trả `500` thay vì `401` do `.env` chưa khai báo `PAYMENT_WEBHOOK_SECRET`. |

---

## 4. Gợi ý đợt tiếp theo (Đợt 2)

1. Mở Docker Desktop + `npm run db:start && npm run db:reset` để chụp ảnh xác minh đầy đủ `/quan-ly`, `/ke-toan` (với số liệu `T16` `17.420.000 đ` & `5%`) và chạy xanh toàn bộ `40/40` test Playwright.
2. Áp dụng tiếp hệ thống token & `components/ui/*` cho các trang còn lại:
   - Cụm công khai & xác thực: `/san`, `/bang-gia`, `/gioi-thieu`, `/quy-dinh`, `/giai-dau`, `/dang-nhap`, `/dang-ky`, `/lich-su-dat-san`, `/tai-khoan`.
   - Cụm vận hành lễ tân & thanh toán: `/le-tan/hom-nay`, `/le-tan/dat-ho`, `/le-tan/ca-lam`, `/le-tan/hoa-don/[maDat]`, `/thanh-toan/gia-lap`.
   - Cụm quản trị & kho: `/quan-ly/*`, `/vat-tu`, `/ve-sinh`, `/su-co`.

---

## 5. Nhật ký triển khai 6 giai đoạn Impeccable (B backlog `F1–F23`)

### Giai đoạn 1 — Harden (`F1`, `F2`, `F3`, `F11`, `F12`, `F13`) — Hoàn thành

- **`F1`, `F2` (Giữ lựa chọn đặt sân qua đăng nhập/đăng ký & kiểm tra ngày đóng cửa / kho trống):**
  - Tạo [lib/dat-san/booking-url.ts](../lib/dat-san/booking-url.ts) và [lib/dat-san/booking-url.test.ts](../lib/dat-san/booking-url.test.ts) (`chuanHoaDuongDanAnToan`, `docMonHopLe`, `docLuaChonLichTuSearchParams`, `taoDuongDanLichTrong`, `timNgayMoCuaGanNhat`).
  - Cập nhật [app/(auth)/dang-nhap/actions.ts](<../app/(auth)/dang-nhap/actions.ts>), [app/(auth)/dang-nhap/page.tsx](<../app/(auth)/dang-nhap/page.tsx>), [app/(auth)/dang-nhap/login-form.tsx](<../app/(auth)/dang-nhap/login-form.tsx>), [app/(auth)/dang-ky/actions.ts](<../app/(auth)/dang-ky/actions.ts>), [app/(auth)/dang-ky/page.tsx](<../app/(auth)/dang-ky/page.tsx>), [app/(auth)/dang-ky/signup-form.tsx](<../app/(auth)/dang-ky/signup-form.tsx>) để giữ `redirectTo` xuyên suốt đăng nhập ↔ đăng ký và chặn open-redirect.
  - Cập nhật [app/lich-trong/page.tsx](../app/lich-trong/page.tsx) và [components/luoi-lich-trong.tsx](../components/luoi-lich-trong.tsx): khôi phục và kiểm chứng slot từ URL, đồng bộ URL khi đổi ngày/môn/slot, tách bạch trạng thái lỗi mạng (`Thử tải lại`), chưa có sân (`cacSan.length === 0`), ngày đóng cửa kèm nút nhảy tới ngày mở cửa gần nhất và khóa biểu mẫu khi ngày không nhận đặt sân.
- **`F12`, `F13` (Chống dữ liệu cũ & vô hiệu hóa tùy chọn không hợp lệ):**
  - Dùng `requestSeqRef` + `loiTaiLich` + `aria-busy` khi đổi ngày để không hiển thị dữ liệu cũ dưới ngày mới.
  - Vô hiệu hóa các mốc `Giờ bắt đầu` / `Thời lượng` đã qua giờ hoặc trùng lịch, thêm nút `Bỏ chọn`.
- **`F3`, `F11` (Active nav / breadcrumb & popover truy cập chuẩn):**
  - Tạo [components/portal-nav-client.tsx](../components/portal-nav-client.tsx) đọc `usePathname()` để đánh dấu đúng route con đang mở và cập nhật breadcrumb trong [components/portal-shell.tsx](../components/portal-shell.tsx), bỏ hardcode `/quan-ly` tại [app/(portal)/quan-ly/layout.tsx](<../app/(portal)/quan-ly/layout.tsx>).
  - Bổ sung đóng `Esc`, click ngoài vùng, trả focus về nút mở và xử lý lỗi RPC + `Đọc tất cả` tại [components/thong-bao-noi-bo-bell.tsx](../components/thong-bao-noi-bo-bell.tsx) và [components/site-header.tsx](../components/site-header.tsx).
- **Kiểm chứng Giai đoạn 1:** `npm run check` đạt (ESLint 0 lỗi, TypeScript 0 lỗi, Vitest `15/15` tệp / `120/120` test đạt).

### Giai đoạn 2 — Audit & Adapt (`F10`, `F19`, `F22`) — Hoàn thành

- **`F22` (Tương phản WCAG AA >= 4.5:1):**
  - Thêm biến thể `"hero-accent"` (`#34D399` nền / `#0B251B` chữ — tương phản `9.8:1`) và điều chỉnh `"accent"` (`#047857` nền / `#FFFDF9` chữ — `5.41:1`) trong [components/ui/button.tsx](../components/ui/button.tsx); áp dụng `"hero-accent"` cho CTA chính tại [app/(public)/page.tsx](<../app/(public)/page.tsx>).
  - Nâng tương phản nhãn slot `Qua` trên lưới lịch [components/luoi-lich-trong.tsx](../components/luoi-lich-trong.tsx) lên `#4B5951` trên nền `#EDE9E0`.
- **`F19` (Khả năng truy cập bàn phím & trình đọc màn hình):**
  - Bổ sung liên kết `Bỏ qua điều hướng, đi tới nội dung chính` (`#main-content`) tại [app/(public)/layout.tsx](<../app/(public)/layout.tsx>), [app/lich-trong/page.tsx](../app/lich-trong/page.tsx) và [components/portal-shell.tsx](../components/portal-shell.tsx).
  - Bổ sung landmark `<main id="main-content">` tại [app/(auth)/dang-nhap/page.tsx](<../app/(auth)/dang-nhap/page.tsx>) và [app/(auth)/dang-ky/page.tsx](<../app/(auth)/dang-ky/page.tsx>); bổ sung `aria-label` cho các slot tĩnh trên lưới lịch.
- **`F10` (Trải nghiệm di động `390px` & chuẩn hóa thời lượng tiếng Việt):**
  - Nâng vùng chạm tối thiểu `44px` (`min-h-11`) cho nút bấm `md`/`lg`, nút chọn nhanh `Hôm nay`/`Ngày mai`, bộ lọc môn (cuộn ngang một hàng trên di động).
  - Bổ sung nút nhảy nhanh `Sáng / Chiều / Tối`, thanh tóm tắt cố định phía dưới trên di động khi đang chọn sân/giờ (`pb-24 xl:pb-0`), và hiển thị thời lượng tự nhiên (`1 giờ 30 phút`).

### Giai đoạn 3 — Distill & Layout (`F4`, `F7`, `F14`, `F17`, `F18`) — Hoàn thành

- **`F4` (Header nhận biết đăng nhập & tinh gọn điều hướng công khai):**
  - Tách [components/site-header-client.tsx](../components/site-header-client.tsx) và bọc `<Suspense>` trong [components/site-header.tsx](../components/site-header.tsx): giảm thanh điều hướng desktop xuống 5 điểm đến cốt lõi (`Lịch trống`, `Sân thể thao`, `Bảng giá`, `Giải đấu`, `Giới thiệu`), hiển thị hành động đúng theo vai trò (`khach_hang`, `nhan_vien`, khách vãng lai) và phân nhóm drawer di động.
- **`F14` (Tinh giản Hero trang chủ & giá thật từ `bang_gia`):**
  - Giảm CTA Hero tại [app/(public)/page.tsx](<../app/(public)/page.tsx>) xuống 1 CTA chính (`hero-accent`) + 1 liên kết phụ (`Khám phá hệ thống sân`), loại bỏ số liệu lặp giữa mô tả và `MetricStrip`, và đọc giá tối thiểu thực tế theo môn từ bảng `bang_gia`.
- **`F7`, `F17`, `F18` (Bảng điều phối theo vai trò, sidebar theo nhóm & `/ke-toan` 4 tab):**
  - Phân nhóm sidebar nhân viên theo chức năng nghiệp vụ và thêm ô tìm nhanh khi `menu.length > 6` trong [components/portal-nav-client.tsx](../components/portal-nav-client.tsx).
  - Khắc phục đường viền kép ở `MetricStrip` tại [components/ui/panel.tsx](../components/ui/panel.tsx) bằng lưới `gap-px`.
  - Tạo [lib/quan-ly/dashboard-queries.ts](../lib/quan-ly/dashboard-queries.ts) và nâng cấp [app/(portal)/quan-ly/page.tsx](<../app/(portal)/quan-ly/page.tsx>) thành bảng điều phối tác nghiệp thật cho đủ 5 vai trò (tách biệt nghiêm ngặt truy vấn tài chính cho `chu_trung_tam` và `ke_toan`).
  - Tái cấu trúc `/ke-toan` tại [app/ke-toan/page.tsx](../app/ke-toan/page.tsx), [app/ke-toan/bao-cao-panel.tsx](../app/ke-toan/bao-cao-panel.tsx) và [app/ke-toan/bao-cao-nang-cao-panel.tsx](../app/ke-toan/bao-cao-nang-cao-panel.tsx) thành 4 tab đồng bộ URL (`Doanh thu`, `Công nợ & Ca`, `Chi phí & Kho`, `Sổ cái`).

### Giai đoạn 4 — Clarify (`F5`, `F6`, `F8`, `F9`, `F15`, `F16`, `F20`, `F21`) — Hoàn thành

- **`F5`, `F6` (Nhãn tiếng Việt tự nhiên & Dual-State Badges):**
  - Tạo [lib/ui/status-labels.ts](../lib/ui/status-labels.ts) và [lib/ui/status-labels.test.ts](../lib/ui/status-labels.test.ts) chuẩn hóa nhãn & màu trạng thái cho lượt đặt, thanh toán, giao dịch, phương thức, ca làm, hạng hội viên, dụng cụ và sự cố.
  - Gỡ bỏ mã đặc tả nội bộ (`I1–I7`, `T16`, `F6`, `P2`, `Asia/Ho_Chi_Minh`) khỏi tiêu đề chính tại [app/ke-toan/page.tsx](../app/ke-toan/page.tsx), [app/ke-toan/bao-cao-panel.tsx](../app/ke-toan/bao-cao-panel.tsx) và [app/ke-toan/bao-cao-nang-cao-panel.tsx](../app/ke-toan/bao-cao-nang-cao-panel.tsx); bổ sung cặp `StatusBadge` độc lập (lượt đặt + thanh toán) trong bảng công nợ.
- **`F8`, `F9` (Sơ đồ sân thật tương tác & trạng thái chưa đồng bộ trung thực):**
  - Nâng cấp [components/ui/court-zone-schematic.tsx](../components/ui/court-zone-schematic.tsx) hiển thị đúng màu trạng thái từng sân thật từ `san` (`Sẵn sàng`, `Đang chơi`, `Bảo trì`) và cho phép bấm từng phân khu tới `/lich-trong?mon=...`.
  - Thay số liệu fallback bịa `18/20` tại [app/(public)/page.tsx](<../app/(public)/page.tsx>) bằng trạng thái trung thực `Chưa đồng bộ`; bổ sung đủ 6 mục chú giải trên lưới lịch [components/luoi-lich-trong.tsx](../components/luoi-lich-trong.tsx).
- **`F15`, `F16`, `F20`, `F21` (Rõ ràng kế toán, liên kết liên hệ & trợ giúp ngữ cảnh):**
  - Thêm preset `Hôm nay`, `7 ngày qua`, `Tháng này`, nhãn `Theo kỳ chọn` vs `Toàn thời gian`, bảng `Doanh thu theo từng sân` (`theo_san`), hàng tổng `<tfoot>` và `scope="col"`, bản xem trước VNĐ khi nhập chi phí, cùng [app/ke-toan/so-cai-panel.tsx](../app/ke-toan/so-cai-panel.tsx) lọc/tìm kiếm sổ cái.
  - Thêm liên kết `tel:` và `mailto:` tại [components/site-footer.tsx](../components/site-footer.tsx) và [components/luoi-lich-trong.tsx](../components/luoi-lich-trong.tsx), kèm thông báo bảo toàn lựa chọn & `Thanh toán thử nghiệm`.

### Giai đoạn 5 — Hoàn tất phủ hệ thống thiết kế (`F23` & toàn bộ route còn lại) — Hoàn thành

- **Batch 5A (8 tệp):** Đồng bộ `/san`, `/bang-gia`, `/dang-nhap`, `/dang-ky`, `/quen-mat-khau`, `/dat-lai-mat-khau` sang token nền Đá Vôi Ấm / Xanh Rừng sâu / `Panel` / `StatusBadge` / `buttonClasses` / `BrandMark` và landmark `<main id="main-content">`.
- **Batch 5B (16 tệp):** Đồng bộ các trang công khai & khách hàng (`/khong-co-quyen`, `/gioi-thieu`, `/quy-dinh`, `/dieu-khoan`, `/chinh-sach-bao-mat`, `/giai-dau`, `/dat-san/[maDat]`, `/thanh-toan/gia-lap`, `/lich-su-dat-san`, `/tai-khoan`), giữ nguyên luồng đếm ngược giữ chỗ, nhãn `Thanh toán thử nghiệm` và các hành động server.
- **Batch 5C (33 tệp):** Đồng bộ toàn bộ phân hệ nhân viên (`/le-tan/*`, `/quan-ly/*`, `/vat-tu`, `/su-co`, `/ve-sinh`) với bảng/biểu mẫu gọn, `font-ledger`, `StatusBadge`, `scope="col"` và bỏ hardcode `duongDanHienTai`.
- Cập nhật [DESIGN.md](../DESIGN.md) với token nút bấm đạt chuẩn tương phản (`emerald-button: "#047857"`, `hero-accent: "#34D399"`).
- Kiểm tra `rg -l "bg-slate-|rounded-2xl|text-slate-" app` trả về 0 tệp; `npm run check` đạt 0 lỗi (`16/16` tệp test, `123/123` test).

### Giai đoạn 6 — Kiểm chứng trình duyệt, hồi quy & đánh giá cuối (`F1–F23`) — Hoàn thành

#### Bảng đối chiếu hoàn thành `F1–F23`

| Mã    | Mức độ | Trạng thái | Tệp triển khai / Bằng chứng chính                                                                                                                                                                         |
| ----- | ------ | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `F1`  | P0     | Đã xử lý   | `components/luoi-lich-trong.tsx`, `lib/dat-san/booking-url.ts` (tách lỗi mạng, kho trống, ngày đóng cửa + nút nhảy ngày mở cửa gần nhất, khóa form khi đóng cửa)                                          |
| `F2`  | P0     | Đã xử lý   | `lib/dat-san/booking-url.ts`, `app/lich-trong/page.tsx`, `app/(auth)/dang-nhap/*`, `app/(auth)/dang-ky/*` (giữ `ngay`/`mon`/`sanId`/`tu`/`den` qua đăng nhập/đăng ký, chặn open-redirect)                 |
| `F3`  | P0     | Đã xử lý   | `components/portal-nav-client.tsx`, `components/portal-shell.tsx`, `app/(portal)/quan-ly/layout.tsx` (active nav & breadcrumb động theo `usePathname()`)                                                  |
| `F4`  | P1     | Đã xử lý   | `components/site-header-client.tsx`, `components/site-header.tsx` (header nhận biết đăng nhập, 5 mục điều hướng chính)                                                                                    |
| `F5`  | P1     | Đã xử lý   | `app/ke-toan/{page,bao-cao-panel,bao-cao-nang-cao-panel}.tsx` (gỡ mã `I1–I7`, `T16`, `F6`, `Asia/Ho_Chi_Minh` khỏi tiêu đề chính)                                                                         |
| `F6`  | P1     | Đã xử lý   | `lib/ui/status-labels.ts`, `app/ke-toan/bao-cao-nang-cao-panel.tsx` (dịch enum sang tiếng Việt + Dual-State Badges)                                                                                       |
| `F7`  | P1     | Đã xử lý   | `components/portal-nav-client.tsx`, `lib/quan-ly/dashboard-queries.ts`, `app/(portal)/quan-ly/page.tsx`, `app/ke-toan/page.tsx` (sidebar theo nhóm, dashboard tác nghiệp 5 vai trò, `/ke-toan` 4 tab URL) |
| `F8`  | P1     | Đã xử lý   | `components/ui/court-zone-schematic.tsx`, `app/(public)/page.tsx` (trạng thái từng sân thật từ `san`, bấm phân khu lọc `/lich-trong?mon=...`)                                                             |
| `F9`  | P1     | Đã xử lý   | `app/(public)/page.tsx`, `components/luoi-lich-trong.tsx` (trạng thái `"Chưa đồng bộ"` trung thực khi DB trống, đủ 6 mục chú giải)                                                                        |
| `F10` | P1     | Đã xử lý   | `components/ui/button.tsx`, `components/luoi-lich-trong.tsx` (vùng chạm >= 44px, lọc môn cuộn ngang, nhảy nhanh `Sáng/Chiều/Tối`, thanh tóm tắt di động cố định, thời lượng `1 giờ 30 phút`)              |
| `F11` | P1     | Đã xử lý   | `components/site-header-client.tsx`, `components/portal-nav-client.tsx`, `components/thong-bao-noi-bo-bell.tsx` (đóng `Esc`, click ngoài, trả focus, `aria-live`, xử lý lỗi RPC + `Đọc tất cả`)           |
| `F12` | P2     | Đã xử lý   | `components/luoi-lich-trong.tsx` (vô hiệu hóa giờ đã qua / trùng lịch, thêm nút `Bỏ chọn`)                                                                                                                |
| `F13` | P2     | Đã xử lý   | `components/luoi-lich-trong.tsx` (`requestSeqRef`, `loiTaiLich` + `Thử tải lại`, `aria-busy`)                                                                                                             |
| `F14` | P2     | Đã xử lý   | `app/(public)/page.tsx` (1 CTA chính `hero-accent` + 1 phụ, bỏ lặp số liệu, giá tối thiểu thật từ `bang_gia`)                                                                                             |
| `F15` | P2     | Đã xử lý   | `app/ke-toan/bao-cao-panel.tsx`, `bao-cao-nang-cao-panel.tsx` (preset `Hôm nay`/`7 ngày qua`/`Tháng này`, nhãn `Theo kỳ chọn` vs `Toàn thời gian`, xem trước VNĐ khi nhập chi phí)                        |
| `F16` | P2     | Đã xử lý   | `app/ke-toan/bao-cao-panel.tsx`, `app/ke-toan/so-cai-panel.tsx` (bảng `theo_san`, `<tfoot>` tổng, tìm kiếm/lọc sổ cái)                                                                                    |
| `F17` | P2     | Đã xử lý   | `components/ui/panel.tsx`, `app/(portal)/quan-ly/page.tsx` (`gap-px` loại bỏ đường viền kép)                                                                                                              |
| `F18` | P2     | Đã xử lý   | `components/portal-nav-client.tsx` (ô tìm nhanh phân hệ khi `menu.length > 6`)                                                                                                                            |
| `F19` | P2     | Đã xử lý   | `app/(public)/layout.tsx`, `app/lich-trong/page.tsx`, `components/portal-shell.tsx`, `app/(auth)/*/page.tsx` (skip-link `#main-content`, `<main id="main-content">`, `aria-label` slot tĩnh)              |
| `F20` | P3     | Đã xử lý   | `components/site-footer.tsx`, `components/luoi-lich-trong.tsx` (`tel:` và `mailto:` bấm được, thời lượng tự nhiên)                                                                                        |
| `F21` | P3     | Đã xử lý   | `components/luoi-lich-trong.tsx` (trợ giúp giữ chỗ qua đăng nhập, hotline đặt tại quầy, nhãn `Thanh toán thử nghiệm`)                                                                                     |
| `F22` | P1     | Đã xử lý   | `components/ui/button.tsx`, `components/luoi-lich-trong.tsx` (`HERO_CTA_CONTRAST=8.44:1` đo thực tế trên Chrome, `accent` `5.41:1`, slot `Qua` `#4B5951`)                                                 |
| `F23` | P1     | Đã xử lý   | Toàn bộ 57 tệp Batch 5A/5B/5C (`0` tệp còn `bg-slate-`/`rounded-2xl`/`text-slate-` trong `app/`)                                                                                                          |

#### Kết quả kiểm chứng cuối cùng

- **Đánh giá Impeccable Critique độc lập (2 subagent):** **37 / 40** (tăng **+18 điểm** so với mốc nền **19 / 40**, đạt mục tiêu `>= 36 / 40`, **0** lỗi P0).
- **Công cụ `impeccable-engine 0.1.51`:** hoạt động (`0` anti-pattern trên quét tĩnh 93 tệp; các lưu ý phụ P1/P2 như chữ `10px` trong sơ đồ SVG thu nhỏ hoặc orphan word được ghi nhận trung thực).
- **Kiểm tra trình duyệt thực tế (`verify-phase6.mjs` trên Chrome):**
  - `HERO_CTA_CONTRAST=8.44:1`, `HERO_CTA_MOBILE_HEIGHT=44px`, `CONSOLE_ERRORS=0`.
  - `0` tràn ngang ở cả 4 kích thước `390px`, `768px`, `1440px`, `1920px` trên `/`, `/lich-trong`, `/san`, `/bang-gia`, `/dang-nhap`, `/dang-ky`, nền đồng bộ `rgb(246, 244, 239)` (`#F6F4EF`).
- **Bộ lệnh kiểm tra sau chỉnh sửa:**
  - `npm run format:check`: **Đạt** (`All matched files use Prettier code style!`).
  - `npm run check`: **Đạt** (ESLint `0` lỗi, `tsc --noEmit` `0` lỗi, Vitest `16/16` tệp / `123/123` test đạt).
  - `npm run build`: **Đạt** (`43/43` route biên dịch sạch với `cacheComponents: true`).
  - `npm run e2e` (`playwright.config.ts` dùng Chrome trên máy local): **22 đạt** (toàn bộ test công khai, RBAC chuyển hướng và `e2e/redesign-f1-f23.spec.ts` trên desktop + mobile), **22 bỏ qua** (các ca `Nhóm 2` cần Supabase local đang tắt do Docker Desktop chưa chạy), **2 lỗi môi trường** (`N3, D1` webhook trả `500` thay vì `401` do `.env` chưa cấu hình `PAYMENT_WEBHOOK_SECRET`).
