# Tổng duyệt demo (Issue `#53`)

Danh sách kiểm tra cho buổi tổng duyệt trên URL thật và ngày demo. Việc ở đây cần người thật làm (ghi dữ liệu
lên Supabase Cloud, quay video, cả nhóm cùng xem), nên chưa được đánh dấu xong. Kịch bản từng bước nằm ở
[kich-ban-demo.md](kich-ban-demo.md); slide ở [slide/slide-thuyet-trinh.pptx](slide/slide-thuyet-trinh.pptx).

- **URL demo:** <https://se100-he-thong-quan-ly-san-the-thao.vercel.app>
- **Supabase Cloud:** dự án `hxgziijehasqraxsvjww`. Chỉ **trưởng nhóm** chạy các lệnh ghi lên cloud ở mục 1.

## 1. Sáng ngày tổng duyệt (và sáng ngày demo): nạp lại dữ liệu

Dữ liệu mẫu tính ngày theo ngày nạp (N, N+1, N+3…), nên phải nạp lại **trong ngày demo**, không nạp từ hôm trước.

- [ ] Kiểm tra migration trên cloud đủ `29/29`, bao gồm 4 migration hoàn thiện mới nhất (`pr4_rbac_tournament_voucher_fixes`, `pr5_multi_slot_booking`, `pr6_guest_online_booking`, `pr10_image_attachments`). Nếu thiếu, trưởng nhóm áp bằng `npx supabase db push`:

  ```bash
  npx supabase migration list --remote
  ```

- [ ] Nạp lại dữ liệu mẫu. **Lệnh này xóa toàn bộ dữ liệu trên cloud**, chỉ trưởng nhóm chạy, sau khi cả nhóm
      đồng ý:

  ```bash
  npx supabase db reset --remote
  ```

- [ ] Kiểm tra hai secret Vault của bộ nhắc lịch còn sau khi reset (SQL Editor trên Supabase):

  ```sql
  select name from vault.decrypted_secrets
  where name in ('se100_cron_dispatch_url', 'se100_cron_secret');
  ```

  Phải trả về 2 dòng. Nếu thiếu, tạo lại bằng `vault.create_secret(...)` với URL
  `https://se100-he-thong-quan-ly-san-the-thao.vercel.app/api/cron/nhac-lich` và giá trị `CRON_SECRET` trên Vercel.

- [ ] Kiểm tra các tác vụ hẹn giờ đang chạy:

  ```sql
  select jobname, schedule, active from cron.job order by jobname;
  ```

  Có `se100_het_han_giu_cho` và `se100_vang_mat_tu_dong` (mỗi phút) và job nhắc lịch.

- [ ] Chạy nhóm ca an toàn trên URL demo, phải đạt `38/38`:

  ```bash
  PLAYWRIGHT_BASE_URL=https://se100-he-thong-quan-ly-san-the-thao.vercel.app npm run e2e:safe
  ```

- [ ] Đăng nhập `ketoan@test.local`, bấm **Tuần mẫu (16–22/11/2026)** trên `/ke-toan`: doanh thu tiền sân
      **17.420.000 đ**, lấp đầy **5%** (T16).

## 2. Chạy toàn bộ kịch bản, cả nhóm cùng xem

- [ ] Chuẩn bị máy demo theo mục 0 của [kich-ban-demo.md](kich-ban-demo.md): ba cửa sổ A (khách `khach02`),
      B (lễ tân), C (chủ trung tâm, sau đó kế toán); zoom trình duyệt 90–100%, tắt thông báo hệ điều hành.
- [ ] Chạy luồng 1 → 6 theo đúng thứ tự mục 2 của kịch bản, mỗi người trình bày phần của mình.
- [ ] Bấm giờ từng phần, ghi vào bảng dưới. Tổng phải **≤ 20 phút**.
- [ ] Ghi lại mọi bước bị lỗi hoặc chậm, sửa kịch bản hoặc mở issue trước ngày demo.
- [ ] Sau buổi tổng duyệt, **nạp lại dữ liệu** (mục 1) vì kịch bản đã hủy `LD-SEED-086`, dùng voucher, chốt ca.

| Phần                     | Người trình bày | Dự kiến | Thực tế | Ghi chú |
| ------------------------ | --------------- | ------- | ------- | ------- |
| Slide mở đầu             | Sỹ              | 2:00    |         |         |
| Luồng 1 Tham khảo        | Thịnh           | 1:00    |         |         |
| Luồng 2 Đặt sân          | Thịnh           | 4:00    |         |         |
| Luồng 3 Xử lý trong ngày | Hiệp            | 2:30    |         |         |
| Luồng 4 Thanh toán       | Thái            | 4:00    |         |         |
| Luồng 5 Sự cố            | Khoa            | 2:30    |         |         |
| Luồng 6 Báo cáo          | Khoa            | 1:30    |         |         |
| Slide kết quả, hỏi đáp   | Sỹ              | 2:30    |         |         |
| **Tổng**                 |                 | 20:00   |         |         |

## 3. Video demo dự phòng

- [ ] Quay màn hình toàn bộ lượt chạy ở mục 2 (có tiếng thuyết minh), độ phân giải tối thiểu 1080p.
- [ ] Lưu video vào thư mục chung của nhóm và một bản trên USB mang theo ngày demo.
- [ ] Ghi đường dẫn video vào Issue `#53`.

## 4. Thử cài trên máy sạch (N10, Issue `#51`)

- [ ] Một thành viên **không** viết README làm theo [README.md](../README.md) trên máy chưa cài dự án, bấm giờ
      từ `git clone` đến khi đăng nhập được ở `http://localhost:3000`. Phải **dưới 10 phút** (không tính thời gian tải
      Docker Desktop lần đầu).
- [ ] Ghi lại bước nào vướng, bổ sung vào mục "Khắc phục sự cố thường gặp" của README.

## 5. Ngày demo

- [ ] Nạp lại dữ liệu và kiểm tra theo mục 1 (sáng ngày demo).
- [ ] Mở sẵn slide, ba cửa sổ trình duyệt đã đăng nhập, video dự phòng.
- [ ] Nếu mạng hoặc URL demo lỗi: xử lý theo mục 3 (kế hoạch dự phòng) của kịch bản, chuyển sang video.
