---
name: Sân Thể thao SE100
description: Hệ thống thiết kế công nghệ thể thao cho trung tâm đa sân, đa môn — Xanh Rừng sâu, điểm nhấn Ngọc Lục Bảo, nền trung tính ấm và kiểu chữ tiếng Việt chuẩn xác.
colors:
  forest-deep: "#0B251B"
  forest-primary: "#0E3124"
  forest-elevated: "#164332"
  forest-hover: "#1D5640"
  emerald-accent: "#059669"
  emerald-button: "#047857"
  hero-accent: "#34D399"
  emerald-bright: "#10B981"
  emerald-tint: "#EBF9F2"
  emerald-line: "#B4E4CE"
  emerald-ink: "#065F46"
  warm-canvas: "#F6F4EF"
  warm-paper: "#FFFDF9"
  warm-stone: "#EDE9E0"
  warm-rule: "#DCD6CA"
  warm-control: "#C5BEB0"
  ink-primary: "#13211B"
  ink-secondary: "#3D4B44"
  ink-muted: "#5D6B63"
  hold-amber: "#B45309"
  hold-amber-tint: "#FEF6E4"
  hold-amber-line: "#E9C46A"
  booked-crimson: "#B91C3C"
  booked-crimson-tint: "#FDF0F2"
  booked-crimson-line: "#F2C2CB"
  active-cobalt: "#0F5C8A"
  active-cobalt-tint: "#EAF4FA"
  refund-plum: "#6B3FA0"
  cleaning-teal: "#0E6E66"
typography:
  display:
    fontFamily: "var(--font-be-vietnam-pro), system-ui, sans-serif"
    fontSize: "3.25rem"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "var(--font-be-vietnam-pro), system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  title:
    fontFamily: "var(--font-be-vietnam-pro), system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "-0.01em"
  body:
    fontFamily: "var(--font-be-vietnam-pro), system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.55
  body-lg:
    fontFamily: "var(--font-be-vietnam-pro), system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: "var(--font-be-vietnam-pro), system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.33
    letterSpacing: "0.02em"
  mono:
    fontFamily: "var(--font-jetbrains-mono), ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.4
    fontFeature: '"tnum" 1'
rounded:
  slot: "2px"
  control: "4px"
  panel: "6px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
  section: "64px"
components:
  button-primary:
    backgroundColor: "{colors.forest-primary}"
    textColor: "{colors.warm-paper}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "10px 18px"
  button-primary-hover:
    backgroundColor: "{colors.forest-hover}"
    textColor: "{colors.warm-paper}"
  button-accent:
    backgroundColor: "{colors.emerald-accent}"
    textColor: "{colors.warm-paper}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "10px 18px"
  button-accent-hover:
    backgroundColor: "{colors.emerald-ink}"
    textColor: "{colors.warm-paper}"
  button-secondary:
    backgroundColor: "{colors.warm-paper}"
    textColor: "{colors.ink-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  button-secondary-hover:
    backgroundColor: "{colors.warm-stone}"
    textColor: "{colors.ink-primary}"
  input-field:
    backgroundColor: "{colors.warm-paper}"
    textColor: "{colors.ink-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
  surface-panel:
    backgroundColor: "{colors.warm-paper}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.panel}"
    padding: "24px"
  ledger-strip:
    backgroundColor: "{colors.warm-paper}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.panel}"
    padding: "16px 20px"
  status-badge:
    backgroundColor: "{colors.emerald-tint}"
    textColor: "{colors.emerald-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "3px 10px"
  grid-slot-available:
    backgroundColor: "{colors.emerald-tint}"
    textColor: "{colors.emerald-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.slot}"
    padding: "8px 4px"
  grid-slot-selected:
    backgroundColor: "{colors.forest-primary}"
    textColor: "{colors.warm-paper}"
    typography: "{typography.label}"
    rounded: "{rounded.slot}"
    padding: "8px 4px"
  sandbox-payment-banner:
    backgroundColor: "{colors.hold-amber-tint}"
    textColor: "{colors.hold-amber}"
    rounded: "{rounded.panel}"
    padding: "14px 18px"
---

# Design System: Sân Thể thao SE100

## Overview

**Creative North Star: "Sân Cổ Điển & Bảng Điều Phối"**

Sân Thể thao SE100 mang bản sắc của một nền tảng công nghệ quản trị trung tâm thể thao chuẩn mực — lấy cảm hứng từ phông nền xanh rừng sâu của các sân thi đấu chuyên nghiệp, vạch sân trắng sắc nét, mặt đá vôi ấm của nhà thi đấu và độ chính xác bảng điểm của thiết bị điều phối. Giao diện chấm dứt hoàn toàn cảm giác "mẫu Tailwind mặc định" với nền xám lạnh, thẻ bo tròn dày đặc hay dải màu gradient trang trí.

Mặt tiền công khai (`Persuade`) cam kết mạnh mẽ bằng khối mở đầu Xanh Rừng sâu kết hợp sơ đồ hình học 3 phân khu sân và dải thông số thời gian thực liền mạch, trong khi các màn hình tác nghiệp (`Operate`: lưới lịch trống, cổng nhân viên, báo cáo kế toán) tiết chế tối đa trên nền trung tính ấm với đường kẻ mảnh, phân cấp dữ liệu sắc sảo và số liệu thẳng hàng (`tabular-nums`).

Hệ thống kiên quyết khước từ thẩm mỹ AI đại trà: không lạm dụng thẻ bo tròn lớn (`rounded-2xl`), không lồng thẻ trong thẻ, không dùng gradient nền hay chữ, không đặt nhãn kicker trang trí phía trên tiêu đề, và không chèn biểu tượng emoji hay số liệu/lời chứng thực không có thật.

**Key Characteristics:**

- Bảng màu nhận diện rõ ràng: Xanh Rừng sâu (`#0E3124`) làm trụ cột kiến trúc, Ngọc Lục Bảo (`#059669` / `#10B981`) cho tín hiệu trực tiếp và điểm nhấn tương tác, đặt trên nền Đá Vôi Ấm (`#F6F4EF`) và Giấy Ngà (`#FFFDF9`).
- Hình khối kiến trúc sắc gọn (`2px` / `4px` / `6px`), ưu tiên đường kẻ chia ô mảnh (`1px`) và bố cục bảng điểm liền khối thay cho các cụm thẻ bo tròn rời rạc.
- Bộ chữ tiếng Việt tối ưu riêng: `Be Vietnam Pro` cho mọi tiêu đề và nội dung giao diện, kết hợp `JetBrains Mono` (`tabular-nums`) cho mã sân, mã đặt, mốc giờ và tiền tệ VNĐ.
- Màu ngữ nghĩa kỷ luật cho vòng đời lượt đặt, trạng thái thanh toán độc lập và 5 vai trò nhân viên.
- Tối ưu song hành cho khách đặt nhanh trên di động (`390px`) và nhân viên thao tác mật độ cao trên máy tính (`1440px`).

## Colors

Bảng màu kết hợp sắc Xanh Rừng kiến trúc và điểm nhấn Ngọc Lục Bảo trên nền trung tính ấm, đi kèm bộ màu trạng thái hài hòa có độ tương phản cao (`>= 4.5:1`).

### Primary

- **Xanh Rừng Sâu** (`forest-primary` `#0E3124`, đậm `forest-deep` `#0B251B`): Màu chủ lực cho khối mở đầu trang chủ, thanh điều hướng dọc của cổng nhân viên (`PortalShell`), nút hành động chính trên nền sáng và ô khung giờ đang chọn.
- **Xanh Rừng Nâng** (`forest-elevated` `#164332`) & **Xanh Rừng Tương Tác** (`forest-hover` `#1D5640`): Trạng thái bề mặt phân lớp trên thanh bên tối và trạng thái hover của nút Xanh Rừng.
- **Ngọc Lục Bảo Nhấn** (`emerald-accent` `#059669`, sáng `emerald-bright` `#10B981`): Điểm nhấn hành động trên nền tối (CTA chính trang chủ), tín hiệu kết nối Realtime, đường chỉ báo mục đang chọn và nút lọc kích hoạt.
- **Sương Ngọc Sân Trống** (`emerald-tint` `#EBF9F2`), **Viền Sân Trống** (`emerald-line` `#B4E4CE`) & **Mực Ngọc Sâu** (`emerald-ink` `#065F46`): Nền, viền và chữ cho ô sân trống, trạng thái `Đã xác nhận` và `Đã thu đủ`.

### Secondary

- **Hổ Phách Giữ Chỗ** (`hold-amber` `#B45309`, nền `hold-amber-tint` `#FEF6E4`, viền `hold-amber-line` `#E9C46A`): Mã hóa trạng thái giữ chỗ 10 phút (`Chờ cọc`, `Đang giữ chỗ`, `Thu một phần`), vai trò Kế toán và biểu ngữ bắt buộc **"Thanh toán thử nghiệm"**.
- **Đỏ Kín Lịch** (`booked-crimson` `#B91C3C`, nền `booked-crimson-tint` `#FDF0F2`, viền `booked-crimson-line` `#F2C2CB`): Ô lịch đã đặt kín, trạng thái hủy/hết hạn/vắng mặt, dư nợ cần thu và thông báo lỗi.
- **Xanh Lam Đang Dùng** (`active-cobalt` `#0F5C8A`, nền `active-cobalt-tint` `#EAF4FA`): Lượt đang sử dụng trên sân, chế độ đặt hộ tại quầy và vai trò Lễ tân.
- **Tím Chờ Hoàn** (`refund-plum` `#6B3FA0`): Trạng thái `Chờ hoàn` và vai trò Quản lý vật tư / Canteen.
- **Ngọc Lam Vệ Sinh** (`cleaning-teal` `#0E6E66`): Vai trò Nhân viên vệ sinh.

### Neutral

- **Đá Vôi Ấm** (`warm-canvas` `#F6F4EF`): Nền trang chính toàn hệ thống — ấm mắt, giảm chói khi nhân viên làm việc trọn ca và tạo chiều sâu tự nhiên dưới bề mặt Giấy Ngà.
- **Giấy Ngà** (`warm-paper` `#FFFDF9`): Bề mặt chính cho bảng điều khiển, bảng báo cáo, thanh đầu trang công khai và ô nhập liệu.
- **Đá Ấm Chìm** (`warm-stone` `#EDE9E0`): Nền tiêu đề bảng, dải tóm tắt phụ, trạng thái hover nhẹ và ô đã qua giờ.
- **Đường Kẻ Phấn** (`warm-rule` `#DCD6CA`): Đường viền mảnh `1px` phân chia bảng, khối nội dung và ranh giới cột.
- **Viền Điều Khiển** (`warm-control` `#C5BEB0`): Đường viền rõ hơn cho ô nhập liệu, danh sách chọn và nút phụ.
- **Mực Rừng Than** (`ink-primary` `#13211B`): Màu chữ chính đậm có ánh xanh rừng nhẹ, sắc nét trên nền ấm.
- **Mực Rêu Phụ** (`ink-secondary` `#3D4B44`) & **Mực Đá Ghi Chú** (`ink-muted` `#5D6B63`): Văn bản giải thích, nhãn cột và chú thích phụ, đảm bảo tỷ lệ tương phản tối thiểu `4.5:1`.

### Named Rules

**The Status-Not-Decoration Rule.** Các màu Hổ Phách, Đỏ Kín Lịch, Xanh Lam, Tím và Ngọc Lam chỉ phục vụ mã hóa trạng thái nghiệp vụ thật hoặc vai trò nhân viên; tuyệt đối không dùng làm nền trang trí hay nút kêu gọi hành động chung.

**The Dual-State Badge Rule.** Trạng thái lượt đặt và trạng thái thanh toán luôn đứng riêng thành hai chỉ báo độc lập cạnh nhau, không bao giờ gộp chung một nhãn.

## Typography

**Display / Body / Label-Mono Fonts:** Toàn bộ hệ thống sử dụng `Be Vietnam Pro` (`--font-be-vietnam-pro`, tải đủ tập ký tự `latin` và `vietnamese`, trọng lượng `400`, `500`, `600`, `700`) được thiết kế riêng để dấu tiếng Việt cân đối ở mọi cỡ chữ, kết hợp `JetBrains Mono` (`--font-jetbrains-mono`, bật `font-variant-numeric: tabular-nums`) cho dữ liệu số và định danh sân bãi.

### Hierarchy

- **Display** (`700`, `32px` trên di động lên `52px` trên desktop, chiều cao dòng `1.08`, độ giãn chữ `-0.025em`): Tiêu đề chính trên nền Xanh Rừng trang chủ, giữ độ cân dòng (`text-wrap: balance`).
- **Headline** (`700`, `24px`–`28px`, chiều cao dòng `1.2`, độ giãn chữ `-0.02em`): Tiêu đề đầu trang tác nghiệp (`Lưới lịch trống`, `Cổng làm việc`, `Kế toán & Báo cáo`) và tiêu đề phân đoạn trang chủ.
- **Title** (`600`, `18px`, chiều cao dòng `1.35`, độ giãn chữ `-0.01em`): Tiêu đề bảng, tiêu đề khu vực xác nhận đặt sân và tên bộ môn.
- **Body** (`400`, `14px`, chiều cao dòng `1.55`): Cỡ chữ chuẩn cho toàn bộ màn hình vận hành, biểu mẫu và bảng dữ liệu.
- **Body Large** (`400`, `16px`, chiều cao dòng `1.65`, giới hạn `65ch`): Văn bản dẫn nhập công khai.
- **Label** (`600`, `12px`, chiều cao dòng `1.33`, độ giãn chữ `+0.02em`): Nhãn trường biểu mẫu, tiêu đề cột bảng, bộ lọc và chữ trong ô lịch (`11px`).
- **Mono** (`600`–`700`, `12px`–`26px`, `JetBrains Mono` + `tabular-nums`): Mã sân (`CL-01`), mã lượt đặt, khung giờ (`06:00 – 22:00`), số tiền VNĐ, tỷ lệ phần trăm và chỉ số KPI.

### Named Rules

**The Monospace Ledger Rule.** Mọi con số cần cộng trừ hoặc so sánh (VNĐ, giờ bán, phần trăm lấp đầy, mã sân, mã giao dịch, mốc giờ `HH:MM`) bắt buộc dùng `JetBrains Mono` với `tabular-nums` và căn phải trong bảng để cột số luôn thẳng tắp.

## Layout

Khung nội dung căn giữa tối đa `1280px` (`max-w-7xl`) với lề ngang thích ứng (`16px` di động `390px`, `24px` máy tính bảng, `32px` desktop `1440px`).

- **Vỏ Công Khai (`SiteHeader` + `SiteFooter`):** Thanh đầu trang cao `64px` trên nền Giấy Ngà (`#FFFDF9`), viền dưới `1px` Đường Kẻ Phấn (`#DCD6CA`). Nhóm điều hướng chính tinh gọn còn các tuyến cốt lõi (`Trang chủ`, `Lịch trống`, `Sân thể thao`, `Bảng giá`, `Giải đấu`, `Giới thiệu`) cùng cụm tài khoản gọn (`Quản lý`, `Đăng nhập`, `Đăng ký`) để tên thương hiệu **Sân Thể thao SE100** luôn hiển thị trọn vẹn, không bao giờ bị cắt chữ trên màn hình `1280px`–`1440px`. Các tuyến phụ (`Lịch sử đặt`, `Tài khoản`, `Quy định`) truy cập gọn qua cụm tài khoản / chân trang và menu di động.
- **Vỏ Cổng Nhân Viên (`PortalShell`):** Thanh bên kiến trúc cố định rộng `256px` nền Xanh Rừng Sâu (`#0E3124`) chứa biểu trưng trung tâm, danh mục phân hệ lọc đúng vai trò từ máy chủ và lối quay về trang công khai; phía trên vùng làm việc là thanh công cụ mảnh nền Giấy Ngà hiển thị tên màn hình, chuông thông báo nội bộ Realtime, thông tin nhân viên kèm huy hiệu vai trò và nút đăng xuất. Trên di động (`< 768px`), thanh bên gập gọn vào trình đơn thả xuống có độ tương phản cao.
- **Lưới Đặt Sân (`/lich-trong`):** Thanh bộ lọc hợp nhất phía trên (chọn ngày, lọc môn, trạng thái Realtime, chú giải màu) và bố cục `8/4` cột phía dưới gồm bảng ma trận sân × khung 30 phút cuộn ngang với cột sân cố định trái (`min-w-[144px]`) song song cùng bảng báo giá & xác nhận đặt sân.
- **Báo Cáo Kế Toán (`/ke-toan`):** Dải lọc kỳ báo cáo và preset `T16`, tiếp nối bằng dải 4 chỉ số KPI liền khối có vạch ngăn mảnh, các bảng phân rã doanh thu/dòng tiền 2 cột có thanh tỷ trọng dữ liệu trực quan, khu vực công nợ & báo cáo nâng cao (`I4`–`I7`), và sổ cái 20 giao dịch bất biến gần nhất.

## Elevation & Depth

Triết lý độ sâu: **Kiến trúc đường kẻ mảnh trên nền ấm — khai báo độ nổi đúng một lần.** Thay vì chồng bóng đổ lên viền hoặc lồng nhiều hộp nổi, các bề mặt tách lớp bằng độ tương phản vật liệu (Đá Vôi Ấm `#F6F4EF` → Giấy Ngà `#FFFDF9` → Đá Ấm Chìm `#EDE9E0`) và đường viền `1px solid #DCD6CA`.

**Shadow Vocabulary**

- **Bóng Lớp Phủ (`shadow-overlay`):** `0 12px 28px -8px rgba(19, 33, 27, 0.16), 0 4px 10px -4px rgba(19, 33, 27, 0.08)` — chỉ dùng cho hộp thả xuống thông báo Realtime và menu di động khi nổi đè lên nội dung.
- **Bề Mặt Tĩnh:** Không dùng bóng đổ (`box-shadow: none`); dùng viền `1px solid #DCD6CA` hoặc nền phân lớp `#EDE9E0`.

### Named Rules

**The Single-Boundary Rule.** Khai báo ranh giới đúng một lần: thẻ tĩnh và bảng dữ liệu dùng viền `1px` Đường Kẻ Phấn không bóng đổ; không lồng thẻ có viền bên trong thẻ có viền, mà dùng đường kẻ ngang/dọc chia ô liền khối.

## Shapes

Ngôn ngữ hình khối sắc nét, tiết chế bo góc để mang lại cảm giác kỹ thuật chính xác của thiết bị điều phối thể thao:

- **Ô Lịch (`2px`):** Ô khung giờ 30 phút trong bảng lịch trống và thanh tỷ trọng dữ liệu.
- **Điều Khiển (`4px`):** Toàn bộ nút bấm, ô nhập liệu, ô chọn, thẻ lọc môn, hộp cảnh báo và khung biểu trưng `S8`.
- **Khối Nội Dung (`6px`):** Bảng lưới lịch, bảng báo cáo, dải KPI liền khối, biểu mẫu xác nhận đặt sân và biểu ngữ `"Thanh toán thử nghiệm"`.
- **Viên Thuốc (`9999px`):** Chỉ dành cho chấm trạng thái trực tuyến và nhãn trạng thái nhỏ gọn.

## Components

Hệ thống cung cấp bộ component tái sử dụng tại `components/ui/` (`Button`, `Badge`, `Panel`, `MetricStrip`, `DataTable`, `BrandMark`) kết nối trực tiếp vào CSS tokens trong `app/globals.css`.

### Primary, Accent & Secondary Buttons

- **Nút Chính (`primary`):** Nền Xanh Rừng (`#0E3124`), chữ Giấy Ngà (`#FFFDF9`), bo `4px`, đệm `10px 18px`. Hover `#1D5640`; focus-visible có viền vòng `2px` `#059669` cách `2px`; disabled giảm độ mờ `50%`.
- **Nút Nhấn Ngọc (`accent`):** Nền `#059669`, chữ `#FFFDF9`, dành cho CTA chính trên nền Xanh Rừng tối và nút xác nhận đặt sân. Hover `#065F46`.
- **Nút Phụ (`secondary`):** Nền `#FFFDF9`, viền `1px` `#C5BEB0`, chữ `#13211B`. Hover nền `#EDE9E0`.

### Inputs & Selects

- Nền `#FFFDF9`, viền `1px` `#C5BEB0`, bo `4px`, đệm `8px 12px`, chữ `14px` `#13211B`. Focus đổi viền sang `#059669` kèm vòng `2px` `rgba(5, 150, 105, 0.2)`.

### Metric Strip (Thay thế 4 hộp KPI rời rạc)

- Một khối ngang thống nhất (`border: 1px solid #DCD6CA`, bo `6px`, nền `#FFFDF9` hoặc nền Xanh Rừng trên hero) chia các cột bằng đường kẻ mảnh `1px`, nhãn gọn trên, số lớn `JetBrains Mono` `tabular-nums` giữa, chú giải ngắn dưới.

### Status & Role Badges

- Nhãn nhỏ bo `9999px` (hoặc `4px` trong bảng) có viền `1px` đồng màu nền nhạt, chữ `12px` bán đậm, tách biệt trạng thái lượt đặt và trạng thái thanh toán.

### Signature Component: Lưới Lịch Trống Thời Gian Thực (`LuoiLichTrong`)

- Thanh công cụ liền mạch phía trên + bảng ma trận `6px` với cột sân cố định trái (`min-w-[144px]`), mã sân in đậm `JetBrains Mono`, ô slot 30 phút bo `2px` phân rõ 6 trạng thái (`Trống`, `Chọn`, `Giữ chỗ`, `Đã đặt`, `Bảo trì`, `Qua`), đặt cạnh bảng báo giá có dải tiêu đề Xanh Rừng rắn chắc.

### Signature Component: Sơ Đồ Phân Khu Sân (`CourtZoneSchematic`)

- Sơ đồ kiến trúc vector vẽ đúng tỷ lệ hình học mặt sân (không phải tranh minh họa hay clip-art) biểu diễn 3 khu vực thực tế của trung tâm: Nhà A (10 sân Cầu lông), Khu B (6 sân Pickleball có mái che), Khu C (4 sân Tennis ngoài trời) đặt trên nền Xanh Rừng ở trang chủ.

## Do's and Don'ts

### Do:

- **Do** sử dụng biến CSS thiết kế trong `app/globals.css` (`--bg-canvas`, `--bg-surface`, `--forest-primary`, `--emerald-accent`, `--border-hairline`) và các component dùng chung trong `components/ui/` thay vì viết màu `slate-*` rời rạc.
- **Do** giữ `Be Vietnam Pro` cho văn bản tiếng Việt và `JetBrains Mono` (`tabular-nums`) cho mọi số tiền VNĐ, mã sân, mã đặt, khung giờ và chỉ số báo cáo.
- **Do** giữ độ bo góc sắc gọn (`2px` / `4px` / `6px`) và dùng dải phân chia bằng đường kẻ mảnh `1px` thay cho thẻ bo tròn lồng thẻ.
- **Do** giữ trọn vẹn mọi quy tắc nghiệp vụ, phân quyền RLS, RPC, biểu ngữ **"Thanh toán thử nghiệm"**, ghi chú chứng từ nội bộ và toàn bộ `data-testid` / `aria-label` của bộ test Playwright.
- **Do** kiểm chứng thực tế ở cả `390px` (không tràn ngang) và `1440px` (không cắt chữ header hay vỡ bảng).

### Don't:

- **Don't** đặt nhãn kicker/eyebrow trang trí phía trên tiêu đề `<h1>`/`<h2>` hoặc dùng thanh màu kẻ dọc một bên thẻ bo tròn.
- **Don't** dùng nền gradient trang trí, glassmorphism mờ đục hay bóng đổ nặng trên các thẻ và bảng tĩnh.
- **Don't** sử dụng emoji làm biểu tượng giao diện; mọi icon đều là SVG mảnh nét nhất quán (`1.75px`, `aria-hidden="true"` khi đi kèm chữ).
- **Don't** gộp trạng thái lượt đặt và trạng thái thanh toán vào cùng một nhãn, hoặc thay đổi câu chữ pháp lý / kiểm thử ngoài phạm vi.
- **Don't** tự bịa lời chứng thực, đánh giá thật hay ảnh sân không tồn tại trong kho tài sản.
