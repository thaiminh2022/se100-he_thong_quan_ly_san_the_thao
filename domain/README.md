# domain/ – Lớp miền (quy tắc nghiệp vụ)

Mọi quy tắc nghiệp vụ trong `docs/dac-ta.md` mục 6 nằm ở đây, dưới dạng lớp TypeScript thuần:
không import React, Next.js hay Supabase. Nhờ vậy:

- test được bằng Vitest mà không cần cơ sở dữ liệu (`npm test`);
- biểu đồ lớp trong báo cáo khớp với mã nguồn (yêu cầu môn SE100).

Dự kiến (theo `docs/ke-hoach.md`):

| File                | Lớp                                              | Issue |
| ------------------- | ------------------------------------------------ | ----- |
| `bang-gia.ts`       | `BangGia` – tính giá theo khung giờ, loại ngày   | 1.7   |
| `luot-dat.ts`       | `LuotDat` – máy trạng thái 7 trạng thái          | 1.7   |
| `hoa-don.ts`        | `HoaDon` – tổng phải trả, còn phải thu (mục 6.3) | 1.10  |
| `chinh-sach-huy.ts` | `ChinhSachHuy` – phí hủy, hoàn cọc               | 1.10  |
| `kho.ts`            | `Kho` – phiếu nhập/xuất, tồn không âm            | 1.12  |

Quy ước: mỗi file có file test cạnh nó (`bang-gia.test.ts`). Tiền là số nguyên VNĐ (`number`,
không dùng số thực). Thời gian là `Date` (lưu `timestamptz`, hiển thị Asia/Ho_Chi_Minh).

Supabase vẫn giữ các ràng buộc cứng (chống trùng lịch, mã giao dịch duy nhất, bảng chỉ thêm)
như lưới an toàn, nhưng quy tắc phải được viết và test ở đây trước.
