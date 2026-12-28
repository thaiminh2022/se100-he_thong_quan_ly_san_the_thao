export const BUCKET_MINH_CHUNG = "minh-chung";
export const SO_ANH_TOI_DA = 5;
export const KICH_THUOC_ANH_TOI_DA_BYTES = 5 * 1024 * 1024;
export const DINH_DANG_ANH_CHO_PHEP = ["image/jpeg", "image/png", "image/webp"] as const;

const DUONG_DAN_BUCKET_HOP_LE = `/storage/v1/object/public/${BUCKET_MINH_CHUNG}/`;

/**
 * Chuẩn hóa danh sách URL ảnh đính kèm trước khi lưu CSDL:
 * - Chỉ chấp nhận URL thuộc bucket công khai `minh-chung` của hệ thống.
 * - Loại bỏ trùng lặp và giới hạn tối đa `maxFiles` (mặc định 5).
 */
export function chuanHoaDanhSachAnh(
  urls: readonly string[] | undefined | null,
  maxFiles: number = SO_ANH_TOI_DA,
): string[] {
  if (!urls || urls.length === 0) return [];
  const daThay = new Set<string>();
  const ketQua: string[] = [];

  for (const raw of urls) {
    if (typeof raw !== "string") continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;

    let hopLe = false;
    try {
      const parsed = new URL(trimmed);
      hopLe =
        (parsed.protocol === "http:" || parsed.protocol === "https:") &&
        parsed.pathname.includes(DUONG_DAN_BUCKET_HOP_LE);
    } catch {
      hopLe = false;
    }

    if (!hopLe || daThay.has(trimmed)) continue;
    daThay.add(trimmed);
    ketQua.push(trimmed);
    if (ketQua.length >= maxFiles) break;
  }

  return ketQua;
}
